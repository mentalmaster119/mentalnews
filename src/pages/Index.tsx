import { Button } from "@/components/ui/button.tsx";
import { Link } from "react-router-dom";
import { Brain, Sparkles, Send, BookOpen } from "lucide-react";
import { motion } from "motion/react";

const FEATURES = [
  {
    icon: Brain,
    color: "bg-primary/10",
    iconColor: "text-primary",
    title: "콘텐츠 큐레이션",
    desc: "스포츠 멘탈코칭 관련 뉴스, 영상, 논문을 한 곳에 수집·정리",
  },
  {
    icon: Sparkles,
    color: "bg-violet-500/10",
    iconColor: "text-violet-600 dark:text-violet-400",
    title: "AI 추천",
    desc: "키워드 기반 AI가 관련 콘텐츠를 자동으로 추천하고 요약",
  },
  {
    icon: Send,
    color: "bg-pink-500/10",
    iconColor: "text-pink-600 dark:text-pink-400",
    title: "SNS 게시물 생성",
    desc: "콘텐츠를 인스타그램·블로그 게시물로 AI가 자동 변환",
  },
  {
    icon: BookOpen,
    color: "bg-emerald-500/10",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    title: "뉴스레터 관리",
    desc: "선수·지도자·팬을 위한 멘탈코칭 뉴스레터 발행 및 관리",
  },
];

export default function Index() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Hero */}
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-3xl mx-auto text-center space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary rounded-full px-4 py-1.5 text-sm font-medium mb-6">
              <Brain className="w-4 h-4" />
              스포츠 멘탈코칭 콘텐츠 허브
            </div>
            <h1 className="text-5xl sm:text-6xl font-bold tracking-tight text-balance leading-tight">
              멘탈코칭 콘텐츠를{" "}
              <span className="text-primary">스마트하게</span>
            </h1>
            <p className="text-lg text-muted-foreground mt-4 max-w-xl mx-auto text-balance">
              스포츠 멘탈코칭 관련 콘텐츠를 수집하고, AI로 SNS 게시물을 생성하고,
              뉴스레터로 발행하는 올인원 도구입니다.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: "easeOut" }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link to="/dashboard">
              <Button size="lg" className="cursor-pointer text-base px-8 gap-2">
                <Brain className="w-5 h-5" />
                대시보드 시작하기
              </Button>
            </Link>
          </motion.div>

          {/* Features */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4, ease: "easeOut" }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-12"
          >
            {FEATURES.map((f) => (
              <div key={f.title} className="text-center space-y-2 p-4">
                <div className={`w-12 h-12 mx-auto rounded-xl ${f.color} flex items-center justify-center`}>
                  <f.icon className={`w-6 h-6 ${f.iconColor}`} />
                </div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-6 text-center text-sm text-muted-foreground border-t">
        <p>&copy; {new Date().getFullYear()} MentalMaster Hub. 스포츠 멘탈코칭 콘텐츠 플랫폼.</p>
      </footer>
    </div>
  );
}
