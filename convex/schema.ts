import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
  }).index("by_token", ["tokenIdentifier"]),

  contents: defineTable({
    userId: v.id("users"),
    title: v.string(),
    url: v.optional(v.string()),
    sourceType: v.union(
      v.literal("news"),
      v.literal("video"),
      v.literal("paper"),
      v.literal("lecture"),
      v.literal("other")
    ),
    category: v.string(),
    summary: v.optional(v.string()),
    memo: v.optional(v.string()),
    tags: v.array(v.string()),
    isFavorite: v.boolean(),
    status: v.union(
      v.literal("inbox"),
      v.literal("reviewed"),
      v.literal("published")
    ),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_status", ["userId", "status"])
    .index("by_user_and_category", ["userId", "category"])
    .searchIndex("search_title", {
      searchField: "title",
      filterFields: ["userId", "status", "category"],
    }),

  snsPosts: defineTable({
    userId: v.id("users"),
    contentId: v.optional(v.id("contents")),
    platform: v.union(
      v.literal("instagram"),
      v.literal("twitter"),
      v.literal("linkedin"),
      v.literal("blog")
    ),
    tone: v.union(
      v.literal("inspirational"),
      v.literal("educational"),
      v.literal("casual"),
      v.literal("professional")
    ),
    title: v.string(),
    body: v.string(),
    hashtags: v.array(v.string()),
    status: v.union(v.literal("draft"), v.literal("ready")),
    sourceTitle: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_platform", ["userId", "platform"])
    .index("by_user_and_status", ["userId", "status"]),

  newsletters: defineTable({
    userId: v.id("users"),
    title: v.string(),
    subject: v.string(),
    body: v.string(),
    status: v.union(v.literal("draft"), v.literal("ready"), v.literal("sent")),
    targetAudience: v.union(
      v.literal("athletes"),
      v.literal("coaches"),
      v.literal("parents"),
      v.literal("all")
    ),
    contentIds: v.array(v.id("contents")),
    sentAt: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_status", ["userId", "status"]),

  subscribers: defineTable({
    userId: v.id("users"),
    email: v.string(),
    name: v.optional(v.string()),
    audience: v.union(
      v.literal("athletes"),
      v.literal("coaches"),
      v.literal("parents"),
      v.literal("all")
    ),
    isActive: v.boolean(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_email", ["userId", "email"])
    .index("by_user_and_audience", ["userId", "audience"]),

  settings: defineTable({
    userId: v.id("users"),
    consultUrl: v.optional(v.string()),   // 상담 신청 링크
    consultLabel: v.optional(v.string()), // 버튼 문구 (기본: "상담 신청하기")
  }).index("by_user", ["userId"]),

  calendarEvents: defineTable({
    userId: v.id("users"),
    title: v.string(),
    date: v.string(), // ISO 8601 UTC date string (YYYY-MM-DD)
    type: v.union(
      v.literal("sns"),
      v.literal("newsletter"),
      v.literal("collect"),
      v.literal("custom")
    ),
    platform: v.optional(v.string()),
    status: v.union(v.literal("planned"), v.literal("done")),
    note: v.optional(v.string()),
    refId: v.optional(v.string()), // SNS 게시물 or 뉴스레터 ID 참조
  })
    .index("by_user", ["userId"])
    .index("by_user_and_date", ["userId", "date"]),
});
