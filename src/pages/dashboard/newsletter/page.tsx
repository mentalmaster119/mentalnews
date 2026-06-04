import { useState } from "react";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated } from "convex/react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog.tsx";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs.tsx";
import {
  Mail,
  Plus,
  Trash2,
  Sparkles,
  Users,
  Send,
  FileText,
  UserPlus,
  Pencil,
  Link,
  Save,
} from "lucide-react";
import { toast } from "sonner";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty.tsx";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

type Audience = "athletes" | "coaches" | "parents" | "all";
type NLStatus = "draft" | "ready" | "sent";

const AUDIENCE_LABELS: Record<Audience, string> = {
  athletes: "운동선수",
  coaches: "코치·지도자",
  parents: "선수 부모님",
  all: "전체",
};

const STATUS_COLORS: Record<NLStatus, string> = {
  draft: "bg-muted text-muted-foreground",
  ready: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  sent: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
};

const STATUS_LABELS: Record<NLStatus, string> = {
  draft: "초안",
  ready: "발송 준비",
  sent: "발송 완료",
};

// ── CTA 설정 카드 ──────────────────────────────────────────
function ConsultCtaSettings() {
  const settings = useQuery(api.settings.getSettings, {});
  const upsert = useMutation(api.settings.upsertSettings);

  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // 설정값이 로드되면 폼 초기화 (한 번만)
  if (settings !== undefined && !initialized) {
    setUrl(settings?.consultUrl ?? "");
    setLabel(settings?.consultLabel ?? "");
    setInitialized(true);
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await upsert({
        consultUrl: url.trim() || undefined,
        consultLabel: label.trim() || undefined,
      });
      toast.success("상담 신청 링크가 저장되었습니다.");
    } catch {
      toast.error("저장에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  if (settings === undefined) return <Skeleton className="h-28 mb-6" />;

  return (
    <Card className="mb-6">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Link className="w-4 h-4 text-primary" />
          상담 신청 CTA 설정
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          설정하면 AI로 생성한 뉴스레터 말미에 상담 신청 버튼이 자동으로 추가됩니다.
        </p>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <label className="text-xs text-muted-foreground mb-1 block">상담 신청 URL</label>
            <Input
              placeholder="예: https://open.kakao.com/... 또는 https://yoursite.com/contact"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div className="sm:w-48">
            <label className="text-xs text-muted-foreground mb-1 block">버튼 문구 (선택)</label>
            <Input
              placeholder="상담 신청하기"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <div className="flex items-end">
            <Button onClick={handleSave} disabled={isSaving} className="cursor-pointer w-full sm:w-auto">
              {isSaving ? <Spinner className="w-4 h-4" /> : <Save className="w-4 h-4 mr-1" />}
              저장
            </Button>
          </div>
        </div>
        {url && (
          <p className="text-xs text-primary mt-2">
            현재 설정된 링크: <a href={url} target="_blank" rel="noreferrer" className="underline">{url}</a>
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ── 통계 카드 ──────────────────────────────────────────────
function StatsRow() {
  const stats = useQuery(api.newsletters.getStats, {});
  if (!stats) return <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>;

  const items = [
    { label: "전체 구독자", value: stats.totalSubscribers, icon: Users },
    { label: "활성 구독자", value: stats.activeSubscribers, icon: Users },
    { label: "작성한 뉴스레터", value: stats.totalNewsletters, icon: FileText },
    { label: "발송 완료", value: stats.sentNewsletters, icon: Send },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
              <item.icon className="w-4 h-4" />
              {item.label}
            </div>
            <p className="text-2xl font-bold">{item.value}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ── 뉴스레터 카드 ──────────────────────────────────────────
function NewsletterCard({
  nl,
  onDelete,
  onStatusChange,
  onEdit,
}: {
  nl: Doc<"newsletters">;
  onDelete: (id: Doc<"newsletters">["_id"]) => void;
  onStatusChange: (id: Doc<"newsletters">["_id"], status: NLStatus) => void;
  onEdit: (nl: Doc<"newsletters">) => void;
}) {
  return (
    <Card className="group hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[nl.status]}`}>
              {STATUS_LABELS[nl.status]}
            </span>
            <Badge variant="outline" className="text-xs">
              {AUDIENCE_LABELS[nl.targetAudience]}
            </Badge>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="icon"
              className="w-7 h-7 text-muted-foreground cursor-pointer"
              onClick={() => onEdit(nl)}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="w-7 h-7 text-destructive cursor-pointer"
              onClick={() => onDelete(nl._id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
        <CardTitle className="text-base leading-snug mt-1">{nl.title}</CardTitle>
        <p className="text-xs text-muted-foreground">제목: {nl.subject}</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-foreground/80 whitespace-pre-wrap line-clamp-3">{nl.body}</p>
        {nl.sentAt && (
          <p className="text-xs text-muted-foreground">
            발송: {new Date(nl.sentAt).toLocaleDateString("ko-KR")}
          </p>
        )}
        <Select
          value={nl.status}
          onValueChange={(v) => onStatusChange(nl._id, v as NLStatus)}
        >
          <SelectTrigger className="h-7 w-36 text-xs cursor-pointer">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="draft">초안</SelectItem>
            <SelectItem value="ready">발송 준비</SelectItem>
            <SelectItem value="sent">발송 완료</SelectItem>
          </SelectContent>
        </Select>
      </CardContent>
    </Card>
  );
}

// ── 뉴스레터 편집 다이얼로그 ──────────────────────────────
function EditNewsletterDialog({
  nl,
  onClose,
}: {
  nl: Doc<"newsletters"> | null;
  onClose: () => void;
}) {
  const updateNL = useMutation(api.newsletters.updateNewsletter);
  const generateNL = useAction(api.ai.generateNewsletter);
  const allContents = useQuery(api.contents.getAllForSNS, {});

  const [title, setTitle] = useState(nl?.title ?? "");
  const [subject, setSubject] = useState(nl?.subject ?? "");
  const [body, setBody] = useState(nl?.body ?? "");
  const [audience, setAudience] = useState<Audience>((nl?.targetAudience as Audience) ?? "all");
  const [selectedIds, setSelectedIds] = useState<string[]>(nl?.contentIds ?? []);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const open = nl !== null;

  const contentPool = allContents ?? [];
  const selectedContents = contentPool.filter((c) => selectedIds.includes(c._id));

  const toggleContent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    if (!title.trim()) { toast.error("뉴스레터 제목을 입력해주세요."); return; }
    if (selectedContents.length === 0) { toast.error("포함할 콘텐츠를 선택해주세요."); return; }
    setIsGenerating(true);
    try {
      const result = await generateNL({
        title,
        targetAudience: audience,
        contentSummaries: selectedContents.map((c) => ({
          title: c.title,
          summary: c.summary,
          tags: c.tags,
          url: c.url,
        })),
      });
      setSubject(result.subject);
      setBody(result.body);
      toast.success("AI가 뉴스레터를 재작성했습니다!");
    } catch {
      toast.error("뉴스레터 생성에 실패했습니다.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!nl) return;
    if (!title.trim() || !subject.trim() || !body.trim()) {
      toast.error("제목, 이메일 제목, 본문을 모두 입력해주세요.");
      return;
    }
    setIsSaving(true);
    try {
      await updateNL({
        id: nl._id,
        title,
        subject,
        body,
        targetAudience: audience,
      });
      toast.success("뉴스레터가 저장되었습니다.");
      onClose();
    } catch {
      toast.error("저장에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Pencil className="w-5 h-5 text-primary" />
            뉴스레터 편집
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* 기본 정보 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">뉴스레터 제목 <span className="text-destructive">*</span></label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">대상 독자</label>
              <Select value={audience} onValueChange={(v) => setAudience(v as Audience)}>
                <SelectTrigger className="cursor-pointer"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체</SelectItem>
                  <SelectItem value="athletes">운동선수</SelectItem>
                  <SelectItem value="coaches">코치·지도자</SelectItem>
                  <SelectItem value="parents">선수 부모님</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* 이메일 제목 */}
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">이메일 제목</label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>

          {/* 본문 */}
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">본문</label>
            <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={10} className="resize-none" />
          </div>

          {/* 콘텐츠 선택 & AI 재생성 */}
          <div className="rounded-lg border p-3 space-y-2">
            <p className="text-xs font-medium text-muted-foreground">AI 재생성을 위한 콘텐츠 선택 (선택사항)</p>
            <div className="border rounded-lg max-h-36 overflow-y-auto divide-y">
              {contentPool.length === 0 ? (
                <p className="p-3 text-sm text-muted-foreground">콘텐츠가 없습니다.</p>
              ) : (
                contentPool.map((c) => (
                  <label key={c._id} className="flex items-center gap-3 px-3 py-2 hover:bg-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(c._id)}
                      onChange={() => toggleContent(c._id)}
                      className="cursor-pointer"
                    />
                    <p className="text-sm truncate">{c.title}</p>
                  </label>
                ))
              )}
            </div>
            <Button
              variant="secondary"
              onClick={handleGenerate}
              disabled={isGenerating || !title.trim() || selectedContents.length === 0}
              className="w-full cursor-pointer"
            >
              {isGenerating
                ? <><Spinner className="w-4 h-4 mr-2" />AI 재작성 중...</>
                : <><Sparkles className="w-4 h-4 mr-2" />AI로 본문 재작성</>}
            </Button>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={onClose} disabled={isSaving} className="cursor-pointer">취소</Button>
          <Button onClick={handleSave} disabled={isSaving} className="cursor-pointer">
            {isSaving && <Spinner className="w-4 h-4 mr-1" />}저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── 뉴스레터 생성 다이얼로그 ──────────────────────────────
function CreateNewsletterDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const contents = useQuery(api.contents.listAll, { status: "reviewed" });
  const allContents = useQuery(api.contents.getAllForSNS, {});
  const createNL = useMutation(api.newsletters.createNewsletter);
  const generateNL = useAction(api.ai.generateNewsletter);
  const settings = useQuery(api.settings.getSettings, {});

  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // 검토 완료 콘텐츠가 없으면 전체 콘텐츠도 보여주기
  const contentPool = (contents && contents.length > 0) ? contents : (allContents ?? []);
  const selectedContents = contentPool.filter((c) => selectedIds.includes(c._id));

  const toggleContent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    if (!title.trim()) { toast.error("뉴스레터 제목을 입력해주세요."); return; }
    if (selectedContents.length === 0) { toast.error("포함할 콘텐츠를 하나 이상 선택해주세요."); return; }
    setIsGenerating(true);
    try {
      const result = await generateNL({
        title,
        targetAudience: audience,
        contentSummaries: selectedContents.map((c) => ({
          title: c.title,
          summary: c.summary,
          tags: c.tags,
          url: c.url,
        })),
      });
      setSubject(result.subject);
      // CTA 버튼 링크가 설정되어 있으면 본문 말미에 추가
      const ctaUrl = settings?.consultUrl;
      const ctaLabel = settings?.consultLabel || "상담 신청하기";
      const ctaSection = ctaUrl
        ? `\n\n---\n🔗 ${ctaLabel}\n${ctaUrl}`
        : "";
      setBody(result.body + ctaSection);
      toast.success("AI가 뉴스레터를 작성했습니다!");
    } catch {
      toast.error("뉴스레터 생성에 실패했습니다.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async (status: NLStatus) => {
    if (!title.trim() || !subject.trim() || !body.trim()) {
      toast.error("제목, 이메일 제목, 본문을 모두 입력해주세요.");
      return;
    }
    setIsSaving(true);
    try {
      await createNL({
        title,
        subject,
        body,
        targetAudience: audience,
        contentIds: selectedIds as Doc<"newsletters">["contentIds"],
        status,
      });
      toast.success(status === "sent" ? "발송 완료로 저장되었습니다." : "저장되었습니다.");
      onClose();
      reset();
    } catch {
      toast.error("저장에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  const reset = () => {
    setTitle(""); setSubject(""); setBody(""); setAudience("all"); setSelectedIds([]);
  };

  const step1Done = title.trim().length > 0;
  const step2Done = selectedIds.length > 0;
  const step3Done = subject.trim().length > 0 && body.trim().length > 0;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); reset(); } }}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary" />
            뉴스레터 작성
          </DialogTitle>
          <p className="text-sm text-muted-foreground pt-1">
            아래 3단계를 순서대로 진행하면 AI가 자동으로 뉴스레터를 작성해줍니다.
          </p>
        </DialogHeader>

        <div className="space-y-5 py-2">

          {/* ── 1단계 ── */}
          <div className="rounded-lg border border-border p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${step1Done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                1
              </span>
              <p className="font-medium text-sm">기본 정보 입력</p>
              {step1Done && <span className="text-xs text-primary ml-auto">완료 ✓</span>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">뉴스레터 제목 <span className="text-destructive">*</span></label>
                <Input placeholder="예: 5월 2주차 멘탈코칭 뉴스" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">대상 독자</label>
                <Select value={audience} onValueChange={(v) => setAudience(v as Audience)}>
                  <SelectTrigger className="cursor-pointer"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">전체</SelectItem>
                    <SelectItem value="athletes">운동선수</SelectItem>
                    <SelectItem value="coaches">코치·지도자</SelectItem>
                    <SelectItem value="parents">선수 부모님</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* ── 2단계 ── */}
          <div className="rounded-lg border border-border p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${step2Done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                2
              </span>
              <p className="font-medium text-sm">포함할 콘텐츠 선택</p>
              {step2Done && <span className="text-xs text-primary ml-auto">{selectedIds.length}개 선택됨 ✓</span>}
            </div>
            <p className="text-xs text-muted-foreground">
              수집함에서 뉴스레터에 담을 콘텐츠를 선택하세요. AI가 선택한 콘텐츠를 바탕으로 뉴스레터를 작성합니다.
            </p>
            <div className="border rounded-lg max-h-44 overflow-y-auto divide-y">
              {contentPool === undefined ? (
                <div className="p-3"><Spinner className="w-4 h-4" /></div>
              ) : contentPool.length === 0 ? (
                <p className="p-3 text-sm text-muted-foreground">콘텐츠가 없습니다. 먼저 콘텐츠를 수집해주세요.</p>
              ) : (
                contentPool.map((c) => (
                  <label key={c._id} className="flex items-center gap-3 px-3 py-2.5 hover:bg-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(c._id)}
                      onChange={() => toggleContent(c._id)}
                      className="cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{c.title}</p>
                      <p className="text-xs text-muted-foreground">{c.category}</p>
                    </div>
                  </label>
                ))
              )}
            </div>
          </div>

          {/* ── 3단계 ── */}
          <div className="rounded-lg border border-border p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${step3Done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                3
              </span>
              <p className="font-medium text-sm">AI로 자동 작성</p>
              {step3Done && <span className="text-xs text-primary ml-auto">작성 완료 ✓</span>}
            </div>
            <p className="text-xs text-muted-foreground">
              1·2단계를 완료한 후 아래 버튼을 누르면 AI가 뉴스레터 본문을 작성해줍니다. 결과물은 직접 수정할 수 있습니다.
            </p>
            <Button
              onClick={handleGenerate}
              disabled={isGenerating || !step1Done || !step2Done}
              className="w-full cursor-pointer"
            >
              {isGenerating
                ? <><Spinner className="w-4 h-4 mr-2" />AI 뉴스레터 작성 중...</>
                : <><Sparkles className="w-4 h-4 mr-2" />AI로 뉴스레터 자동 작성</>}
            </Button>

            {(subject || body) && (
              <div className="space-y-3 pt-2 border-t">
                <p className="text-xs text-muted-foreground">AI가 작성한 내용을 확인하고 필요하면 수정하세요.</p>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">이메일 제목</label>
                  <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">본문</label>
                  <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} className="resize-none" />
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="ghost" onClick={() => { onClose(); reset(); }} disabled={isSaving} className="cursor-pointer">취소</Button>
          <Button variant="secondary" onClick={() => handleSave("draft")} disabled={isSaving || !step1Done} className="cursor-pointer">
            {isSaving && <Spinner className="w-4 h-4 mr-1" />}초안 저장
          </Button>
          <Button onClick={() => handleSave("ready")} disabled={isSaving || !step1Done || !step3Done} className="cursor-pointer">
            {isSaving && <Spinner className="w-4 h-4 mr-1" />}발송 준비
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── 구독자 탭 ──────────────────────────────────────────────
function SubscribersTab() {
  const subscribers = useQuery(api.newsletters.listSubscribers, {});
  const addSub = useMutation(api.newsletters.addSubscriber);
  const removeSub = useMutation(api.newsletters.removeSubscriber);

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [audience, setAudience] = useState<Audience>("all");
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    if (!email.trim()) { toast.error("이메일을 입력해주세요."); return; }
    setIsAdding(true);
    try {
      await addSub({ email: email.trim(), name: name.trim() || undefined, audience });
      toast.success("구독자가 추가되었습니다.");
      setEmail(""); setName("");
    } catch {
      toast.error("이미 등록된 이메일이거나 추가에 실패했습니다.");
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 추가 폼 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <UserPlus className="w-4 h-4" />구독자 추가
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input placeholder="이름 (선택)" value={name} onChange={(e) => setName(e.target.value)} className="sm:w-32" />
            <Input placeholder="이메일 주소" value={email} onChange={(e) => setEmail(e.target.value)} className="flex-1" />
            <Select value={audience} onValueChange={(v) => setAudience(v as Audience)}>
              <SelectTrigger className="sm:w-36 cursor-pointer"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체</SelectItem>
                <SelectItem value="athletes">선수</SelectItem>
                <SelectItem value="coaches">코치</SelectItem>
                <SelectItem value="parents">부모님</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleAdd} disabled={isAdding} className="cursor-pointer">
              {isAdding ? <Spinner className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 목록 */}
      {subscribers === undefined ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
      ) : subscribers.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Users /></EmptyMedia>
            <EmptyTitle>구독자가 없습니다</EmptyTitle>
            <EmptyDescription>위에서 구독자를 추가해보세요</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="border rounded-lg divide-y">
          {subscribers.map((sub) => (
            <div key={sub._id} className="flex items-center justify-between px-4 py-2.5">
              <div className="flex items-center gap-3">
                <div className={`w-2 h-2 rounded-full ${sub.isActive ? "bg-green-500" : "bg-muted-foreground"}`} />
                <div>
                  {sub.name && <p className="text-sm font-medium">{sub.name}</p>}
                  <p className="text-sm text-muted-foreground">{sub.email}</p>
                </div>
                <Badge variant="outline" className="text-xs">{AUDIENCE_LABELS[sub.audience]}</Badge>
              </div>
              <Button variant="ghost" size="icon" className="w-7 h-7 text-destructive cursor-pointer" onClick={() => removeSub({ id: sub._id }).then(() => toast.success("구독자가 삭제되었습니다."))}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── 메인 페이지 ────────────────────────────────────────────
function NewsletterPageInner() {
  const newsletters = useQuery(api.newsletters.listNewsletters, {});
  const deleteNL = useMutation(api.newsletters.deleteNewsletter);
  const updateNL = useMutation(api.newsletters.updateNewsletter);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Doc<"newsletters"> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Doc<"newsletters">["_id"] | null>(null);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteNL({ id: deleteTarget });
    toast.success("뉴스레터가 삭제되었습니다.");
    setDeleteTarget(null);
  };

  const handleStatusChange = async (id: Doc<"newsletters">["_id"], status: NLStatus) => {
    const patch: { status: NLStatus; sentAt?: string } = { status };
    if (status === "sent") patch.sentAt = new Date().toISOString();
    await updateNL({ id, ...patch });
    toast.success("상태가 변경되었습니다.");
  };

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">뉴스레터 관리</h1>
          <p className="text-muted-foreground text-sm mt-1">AI로 뉴스레터를 작성하고 구독자를 관리합니다</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="cursor-pointer">
          <Plus className="w-4 h-4 mr-2" />새 뉴스레터
        </Button>
      </div>

      <StatsRow />

      <ConsultCtaSettings />

      <Tabs defaultValue="newsletters">
        <TabsList className="mb-4">
          <TabsTrigger value="newsletters" className="cursor-pointer">뉴스레터</TabsTrigger>
          <TabsTrigger value="subscribers" className="cursor-pointer">구독자</TabsTrigger>
        </TabsList>

        <TabsContent value="newsletters">
          {newsletters === undefined ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-48" />)}
            </div>
          ) : newsletters.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon"><Mail /></EmptyMedia>
                <EmptyTitle>뉴스레터가 없습니다</EmptyTitle>
                <EmptyDescription>AI로 첫 뉴스레터를 작성해보세요</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button onClick={() => setCreateOpen(true)} className="cursor-pointer">
                  <Plus className="w-4 h-4 mr-2" />첫 뉴스레터 만들기
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {newsletters.map((nl) => (
                <NewsletterCard key={nl._id} nl={nl} onDelete={(id) => setDeleteTarget(id)} onStatusChange={handleStatusChange} onEdit={setEditTarget} />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="subscribers">
          <SubscribersTab />
        </TabsContent>
      </Tabs>

      <CreateNewsletterDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      <EditNewsletterDialog key={editTarget?._id ?? "none"} nl={editTarget} onClose={() => setEditTarget(null)} />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>뉴스레터를 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              삭제하면 복구할 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="cursor-pointer">취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 cursor-pointer"
            >
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function NewsletterPage() {
  return (
    <Authenticated>
      <NewsletterPageInner />
    </Authenticated>
  );
}
