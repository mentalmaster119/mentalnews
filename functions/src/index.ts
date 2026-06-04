import { onCall, HttpsError } from "firebase-functions/v2/https";
import { onSchedule } from "firebase-functions/v2/scheduler";
import * as admin from "firebase-admin";
import OpenAI from "openai";

// Initialize Firebase Admin
admin.initializeApp();
const db = admin.firestore();

// Helper to get OpenAI client
const getOpenAI = () => {
  const apiKey = process.env.HERCULES_API_KEY || "dummy-api-key";
  return new OpenAI({
    baseURL: "https://ai-gateway.hercules.app/v1",
    apiKey: apiKey,
  });
};

// ── 1. AI RECOMMENDER SERVICES ─────────────────────────────────────────

// Search and Recommend
export const ai_searchAndRecommend = onCall(async (request) => {
  const { keywords, sport, topic } = request.data as {
    keywords: string[];
    sport?: string;
    topic?: string;
  };
  
  const openai = getOpenAI();
  const keywordStr = keywords.join(", ");
  const sportContext = sport ? `종목: ${sport}` : "";
  const topicContext = topic ? `주제: ${topic}` : "";

  const systemPrompt = `당신은 스포츠 멘탈코칭 분야의 전문 콘텐츠 큐레이터입니다.
사용자가 제공하는 키워드와 맥락을 기반으로, 스포츠 선수와 지도자를 위한 멘탈코칭 관련 콘텐츠를 추천합니다.

응답은 반드시 아래 JSON 형식으로 제공하세요:
{
  "recommendations": [
    {
      "title": "콘텐츠 제목 (구체적이고 흥미로운 제목)",
      "summary": "콘텐츠 요약 (2-3문장, 핵심 인사이트 포함)",
      "sourceType": "news | video | paper | lecture | other 중 하나",
      "category": "멘탈 트레이닝 | 스포츠 심리학 | 선수 인터뷰 | 코칭 기법 | 퍼포먼스 | 회복/부상 극복 | 팀 다이나믹스 | 기타 중 하나",
      "tags": ["관련 태그 3-5개"],
      "snsIdea": "이 콘텐츠를 인스타그램/블로그에 활용할 수 있는 짧은 아이디어"
    }
  ]
}

5개의 추천 콘텐츠를 생성하세요. 실제 최신 트렌드와 연구 결과를 반영하되, 한국 스포츠 맥락에도 적합한 내용을 포함하세요.`;

  const userPrompt = `키워드: ${keywordStr}
${sportContext}
${topicContext}

위 키워드와 맥락을 기반으로 스포츠 멘탈코칭 관련 콘텐츠를 추천해주세요.`;

  try {
    const response = await openai.chat.completions.create({
      model: "openai/gpt-5-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content) as {
      recommendations?: any[];
    };
    return parsed.recommendations ?? [];
  } catch (error: any) {
    throw new HttpsError("internal", `AI 추천 생성에 실패했습니다: ${error.message}`);
  }
});

// Summarize Content
export const ai_summarizeContent = onCall(async (request) => {
  const { title, url, context } = request.data as {
    title: string;
    url?: string;
    context?: string;
  };
  
  const openai = getOpenAI();
  const systemPrompt = `당신은 스포츠 멘탈코칭 전문가이자 콘텐츠 큐레이터입니다.
제공된 콘텐츠 정보를 바탕으로 짧고 임팩트 있는 요약을 작성합니다.
요약은 멘탈코칭 관점에서 핵심 인사이트를 강조해야 합니다.
2-3문장으로 간결하게 작성하세요.`;

  const userPrompt = `제목: ${title}
${url ? `URL: ${url}` : ""}
${context ? `추가 맥락: ${context}` : ""}

위 콘텐츠를 멘탈코칭 관점에서 요약해주세요.`;

  try {
    const response = await openai.chat.completions.create({
      model: "openai/gpt-5-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });
    return { summary: response.choices[0]?.message?.content ?? "" };
  } catch (error: any) {
    throw new HttpsError("internal", `요약 생성에 실패했습니다: ${error.message}`);
  }
});

// Suggest Tags
export const ai_suggestTags = onCall(async (request) => {
  const { title, summary } = request.data as {
    title: string;
    summary?: string;
  };
  
  const openai = getOpenAI();
  const systemPrompt = `스포츠 멘탈코칭 콘텐츠에 적합한 태그를 5-8개 추천합니다.
태그는 짧고 검색하기 좋은 단어/구로 작성하세요.
응답은 반드시 아래 JSON 형식으로:
{ "tags": ["태그1", "태그2", ...] }`;

  const userPrompt = `제목: ${title}
${summary ? `요약: ${summary}` : ""}`;

  try {
    const response = await openai.chat.completions.create({
      model: "openai/gpt-5-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });
    const content = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content) as { tags?: string[] };
    return parsed.tags ?? [];
  } catch {
    return [];
  }
});

// Generate SNS Post
export const ai_generateSnsPost = onCall(async (request) => {
  const { platform, tone, sourceTitle, sourceSummary, tags } = request.data as {
    platform: "instagram" | "blog";
    tone: "inspirational" | "educational" | "casual" | "professional";
    sourceTitle: string;
    sourceSummary?: string;
    tags?: string[];
  };
  
  const openai = getOpenAI();
  const platformLabel = platform === "instagram" ? "인스타그램" : "블로그";
  const toneMap: Record<string, string> = {
    inspirational: "영감을 주고 동기부여가 되는",
    educational: "교육적이고 정보 전달에 집중하는",
    casual: "친근하고 편안한",
    professional: "전문적이고 신뢰감 있는",
  };
  const toneLabel = toneMap[tone] ?? tone;

  const systemPrompt = `당신은 스포츠 멘탈코칭 전문 SNS 콘텐츠 작성자입니다.
주어진 콘텐츠를 기반으로 ${platformLabel} 게시물을 작성합니다.
톤앤매너: ${toneLabel} 스타일

응답은 반드시 아래 JSON 형식으로 제공하세요:
{
  "title": "게시물 제목 (블로그용, 인스타는 첫 줄)",
  "body": "게시물 본문 (${platform === "instagram" ? "150-300자, 줄바꿈 포함, 이모지 적절히 활용" : "500-800자, 단락 구분, 소제목 포함"})",
  "hashtags": ["해시태그1", "해시태그2", "해시태그3", "해시태그4", "해시태그5"]
}`;

  const userPrompt = `콘텐츠 제목: ${sourceTitle}
${sourceSummary ? `요약: ${sourceSummary}` : ""}
${tags && tags.length > 0 ? `태그: ${tags.join(", ")}` : ""}

위 콘텐츠를 바탕으로 ${platformLabel} 게시물을 작성해주세요.`;

  try {
    const response = await openai.chat.completions.create({
      model: "openai/gpt-5-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });
    const content = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content) as {
      title?: string;
      body?: string;
      hashtags?: string[];
    };
    return {
      title: parsed.title ?? "",
      body: parsed.body ?? "",
      hashtags: parsed.hashtags ?? [],
    };
  } catch (error: any) {
    throw new HttpsError("internal", `SNS 게시물 생성에 실패했습니다: ${error.message}`);
  }
});

// Generate Newsletter
export const ai_generateNewsletter = onCall(async (request) => {
  const { title, targetAudience, contentSummaries } = request.data as {
    title: string;
    targetAudience: "athletes" | "coaches" | "parents" | "all";
    contentSummaries: Array<{
      title: string;
      summary?: string;
      tags: string[];
      url?: string;
    }>;
  };
  
  const openai = getOpenAI();
  const audienceMap: Record<string, string> = {
    athletes: "운동선수",
    coaches: "스포츠 지도자·코치",
    parents: "선수 부모님",
    all: "선수·지도자·부모 모두",
  };
  const audienceLabel = audienceMap[targetAudience] ?? targetAudience;

  const contentList = contentSummaries
    .map((c, i) => `${i + 1}. ${c.title}${c.summary ? `\n   요약: ${c.summary}` : ""}`)
    .join("\n");

  const sourceLines = contentSummaries
    .filter((c) => c.url)
    .map((c, i) => `${i + 1}. ${c.title}\n   ${c.url}`);
  const sourcesSection = sourceLines.length > 0
    ? `\n\n---\n📌 참고 출처\n${sourceLines.join("\n")}`
    : "";

  const systemPrompt = `당신은 스포츠 멘탈코칭 전문 뉴스레터 편집자입니다.
대상 독자: ${audienceLabel}
아래 콘텐츠들을 바탕으로 읽기 쉽고 유익한 뉴스레터를 작성하세요.

응답은 반드시 아래 JSON 형식으로:
{
  "subject": "이메일 제목 (임팩트 있게, 50자 이내)",
  "body": "뉴스레터 본문 (인사말 → 이번 호 주요 내용 소개 → 각 콘텐츠 소개 → 마무리 인사, 총 500-800자)"
}`;

  const userPrompt = `뉴스레터 제목: ${title}
대상: ${audienceLabel}

포함할 콘텐츠:
${contentList}

위 내용을 바탕으로 뉴스레터를 작성해주세요.`;

  try {
    const response = await openai.chat.completions.create({
      model: "openai/gpt-5-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });
    const content = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(content) as { subject?: string; body?: string };
    return {
      subject: parsed.subject ?? "",
      body: (parsed.body ?? "") + sourcesSection,
    };
  } catch (error: any) {
    throw new HttpsError("internal", `뉴스레터 생성에 실패했습니다: ${error.message}`);
  }
});

// ── 2. RSS COLLECT & EXTRACTION ──────────────────────────────────────

const RSS_QUERIES = [
  { query: "sports psychology mental training", label: "멘탈 트레이닝" },
  { query: "athlete mental health resilience", label: "심리적 회복력" },
  { query: "sports motivation confidence performance", label: "동기부여/자신감" },
  { query: "sports mental coaching technique", label: "코칭 기법" },
  { query: "athlete injury comeback mental", label: "부상 극복" },
  { query: "team dynamics leadership sports", label: "팀 다이나믹스" },
  { query: "youth athlete mental development", label: "유소년 코칭" },
  { query: "performance anxiety pressure management sports", label: "압박감 관리" },
];

type RssItem = {
  title: string;
  url: string;
  description: string;
  pubDate: string;
  source: string;
};

type EnrichedItem = {
  title: string;
  url: string;
  summary: string;
  sourceType: "news" | "video" | "paper" | "lecture" | "other";
  category: string;
  tags: string[];
};

function parseRssXml(xml: string): RssItem[] {
  const items: RssItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];

    const titleMatch = block.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>/) ||
      block.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/) ||
      block.match(/<guid[^>]*>(https?:\/\/[^\s<]+)<\/guid>/);
    const descMatch = block.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>/) ||
      block.match(/<description>([\s\S]*?)<\/description>/);
    const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/);

    if (titleMatch && linkMatch) {
      let url = linkMatch[1].trim();
      url = url.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

      const title = titleMatch[1]
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .trim();

      const description = descMatch
        ? descMatch[1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim().slice(0, 300)
        : "";

      items.push({
        title,
        url,
        description,
        pubDate: dateMatch?.[1]?.trim() ?? new Date().toISOString(),
        source: sourceMatch?.[1]?.replace(/<[^>]+>/g, "").trim() ?? "Unknown",
      });
    }
  }
  return items;
}

async function fetchRssItems(queryText: string, maxItems = 3): Promise<RssItem[]> {
  const encoded = encodeURIComponent(queryText);
  const urls = [
    `https://news.google.com/rss/search?q=${encoded}&hl=en-US&gl=US&ceid=US:en`,
    `https://news.google.com/rss/search?q=${encodeURIComponent(queryText + " 스포츠 멘탈")}&hl=ko&gl=KR&ceid=KR:ko`,
  ];

  const allItems: RssItem[] = [];

  for (const rssUrl of urls) {
    try {
      const res = await fetch(rssUrl, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; RSS Reader)" },
      });
      if (!res.ok) continue;
      const xml = await res.text();
      const items = parseRssXml(xml);
      allItems.push(...items.slice(0, maxItems));
    } catch {
      // ignore individual failures
    }
  }

  const seen = new Set<string>();
  return allItems.filter((item) => {
    if (seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  }).slice(0, maxItems);
}

async function enrichWithAI(
  openai: OpenAI,
  items: RssItem[],
  topicLabel: string
): Promise<EnrichedItem[]> {
  if (items.length === 0) return [];

  const itemsText = items
    .map((it, i) => `[${i + 1}] 제목: ${it.title}\n설명: ${it.description || "없음"}\n출처: ${it.source}`)
    .join("\n\n");

  const prompt = `다음은 "${topicLabel}" 주제로 수집된 스포츠 멘탈코칭 관련 기사들입니다.
각 기사를 멘탈코칭 관점에서 분류하고 한국어로 요약해주세요.

${itemsText}

응답은 반드시 아래 JSON 형식으로:
{
  "items": [
    {
      "index": 1,
      "summary": "멘탈코칭 관점의 핵심 내용 한국어 요약 (2문장)",
      "sourceType": "news | video | paper | lecture | other 중 하나",
      "category": "멘탈 트레이닝 | 스포츠 심리학 | 선수 인터뷰 | 코칭 기법 | 퍼포먼스 | 회복/부상 극복 | 팀 다이나믹스 | 기타 중 하나",
      "tags": ["태그1", "태그2", "태그3"]
    }
  ]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "openai/gpt-5-mini",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw) as {
      items?: any[];
    };

    return (parsed.items ?? []).map((enriched) => {
      const original = items[enriched.index - 1];
      if (!original) return null;
      return {
        title: original.title,
        url: original.url,
        summary: enriched.summary,
        sourceType: (["news", "video", "paper", "lecture", "other"].includes(enriched.sourceType)
          ? enriched.sourceType
          : "news") as EnrichedItem["sourceType"],
        category: enriched.category,
        tags: enriched.tags ?? [],
      };
    }).filter((x): x is EnrichedItem => x !== null);
  } catch {
    return items.map((item) => ({
      title: item.title,
      url: item.url,
      summary: item.description || "내용 요약을 불러오지 못했습니다.",
      sourceType: "news" as const,
      category: topicLabel,
      tags: [],
    }));
  }
}

// RSS + AI 결합 수동 수집 액션 (Callable 함수)
export const rssCollect_runNow = onCall(async (request) => {
  const { userId, topics } = request.data as {
    userId: string;
    topics?: number[];
  };

  const openai = getOpenAI();
  const selectedQueries =
    topics && topics.length > 0
      ? topics.map((i) => RSS_QUERIES[i]).filter(Boolean)
      : RSS_QUERIES;

  const allEnriched: EnrichedItem[] = [];
  let rssCount = 0;

  for (const { query: qText, label } of selectedQueries) {
    try {
      const rssItems = await fetchRssItems(qText, 3);
      rssCount += rssItems.length;
      const enriched = await enrichWithAI(openai, rssItems, label);
      allEnriched.push(...enriched);
    } catch {
      // ignore
    }
  }

  if (allEnriched.length > 0) {
    const batch = db.batch();
    allEnriched.forEach((item) => {
      const docRef = db.collection("contents").doc();
      batch.set(docRef, {
        userId,
        title: item.title,
        url: item.url,
        summary: item.summary,
        sourceType: item.sourceType,
        category: item.category,
        tags: item.tags,
        isFavorite: false,
        status: "inbox",
        _creationTime: Date.now(),
      });
    });
    await batch.commit();
  }

  return { collected: allEnriched.length, fromRss: rssCount };
});

// ── 3. SCHEDULED CRON AUTOCOLLECT ─────────────────────────────────────

const TOPIC_BATCHES = [
  [
    "멘탈 트레이닝 / 심리적 회복력",
    "동기부여 / 자신감",
    "경기 압박감 / 긴장 관리",
    "부상 극복 / 재활 멘탈",
  ],
  [
    "팀 다이나믹스 / 리더십",
    "퍼포먼스 최적화",
    "유소년 선수 멘탈 코칭",
    "선수 인터뷰 / 사례",
  ],
];

async function fetchTopicContents(openai: OpenAI, topic: string) {
  const systemPrompt = `당신은 스포츠 멘탈코칭 분야의 전문 콘텐츠 큐레이터입니다.
최신 트렌드, 연구, 사례를 기반으로 주어진 주제의 콘텐츠 2개를 추천합니다.

응답은 반드시 아래 JSON 형식으로:
{
  "items": [
    {
      "title": "구체적이고 흥미로운 콘텐츠 제목",
      "summary": "멘탈코칭 관점의 핵심 인사이트 요약 (2-3문장)",
      "sourceType": "news | video | paper | lecture | other 중 하나",
      "category": "멘탈 트레이닝 | 스포츠 심리학 | 선수 인터뷰 | 코칭 기법 | 퍼포먼스 | 회복/부상 극복 | 팀 다이나믹스 | 기타 중 하나",
      "tags": ["태그1", "태그2", "태그3"]
    }
  ]
}`;

  const response = await openai.chat.completions.create({
    model: "openai/gpt-5-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: `주제: ${topic}\n전 세계 모든 종목 대상, 한국 스포츠 맥락 포함하여 최신 콘텐츠 2개를 추천해주세요.` },
    ],
    response_format: { type: "json_object" },
  });

  const raw = response.choices[0]?.message?.content ?? "{}";
  const parsed = JSON.parse(raw) as { items?: any[] };
  return parsed.items ?? [];
}

// Scheduled Function: Runs every Tuesday and Friday at 9:00 AM KST (00:00 UTC)
export const autoCollect_weeklyCollect = onSchedule({
  schedule: "0 0 * * 2,5", // Tuesday (2) and Friday (5) at 00:00 UTC
  timeZone: "Asia/Seoul",
}, async () => {
  const openai = getOpenAI();
  const dayOfWeek = new Date().getDay();
  const batchIndex = dayOfWeek === 5 ? 1 : 0;
  const topics = TOPIC_BATCHES[batchIndex];

  // Get all users
  const usersSnapshot = await db.collection("users").get();
  if (usersSnapshot.empty) return;

  const allItems: any[] = [];
  for (const topic of topics) {
    try {
      const items = await fetchTopicContents(openai, topic);
      allItems.push(...items);
    } catch {
      // ignore topic error
    }
  }

  if (allItems.length === 0) return;

  // Insert contents for all users
  const batch = db.batch();
  usersSnapshot.docs.forEach((uDoc) => {
    allItems.forEach((item) => {
      const docRef = db.collection("contents").doc();
      batch.set(docRef, {
        userId: uDoc.id,
        title: item.title,
        url: item.url || "",
        summary: item.summary,
        sourceType: item.sourceType,
        category: item.category,
        tags: item.tags || [],
        isFavorite: false,
        status: "inbox",
        _creationTime: Date.now(),
      });
    });
  });
  
  await batch.commit();
  console.log(`Weekly collection completed for ${usersSnapshot.size} users.`);
});
