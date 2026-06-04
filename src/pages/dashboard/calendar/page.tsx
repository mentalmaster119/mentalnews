import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated } from "convex/react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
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
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  CheckCircle2,
  Circle,
  CalendarDays,
  Send,
  Mail,
  Download,
  PenLine,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils.ts";
import { Spinner } from "@/components/ui/spinner.tsx";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

type EventType = "sns" | "newsletter" | "collect" | "custom";
type EventStatus = "planned" | "done";

const TYPE_CONFIG: Record<EventType, { label: string; color: string; icon: React.ReactNode }> = {
  sns: {
    label: "SNS",
    color: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
    icon: <Send className="w-3 h-3" />,
  },
  newsletter: {
    label: "뉴스레터",
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    icon: <Mail className="w-3 h-3" />,
  },
  collect: {
    label: "수집",
    color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
    icon: <Download className="w-3 h-3" />,
  },
  custom: {
    label: "기타",
    color: "bg-muted text-muted-foreground",
    icon: <PenLine className="w-3 h-3" />,
  },
};

const DAYS_KO = ["일", "월", "화", "수", "목", "금", "토"];
const MONTHS_KO = ["1월", "2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function formatDate(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// ── 이벤트 추가 다이얼로그 ────────────────────────────────
function AddEventDialog({
  open,
  onClose,
  defaultDate,
}: {
  open: boolean;
  onClose: () => void;
  defaultDate: string;
}) {
  const createEvent = useMutation(api.calendar.create);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [type, setType] = useState<EventType>("sns");
  const [note, setNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!title.trim()) { toast.error("일정 제목을 입력해주세요."); return; }
    setIsSaving(true);
    try {
      await createEvent({ title, date, type, status: "planned", note: note || undefined });
      toast.success("일정이 추가되었습니다.");
      onClose();
      setTitle(""); setNote("");
    } catch {
      toast.error("저장에 실패했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-primary" />
            일정 추가
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">제목</label>
            <Input placeholder="일정 제목 입력" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">날짜</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">유형</label>
              <Select value={type} onValueChange={(v) => setType(v as EventType)}>
                <SelectTrigger className="cursor-pointer"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sns">SNS 게시</SelectItem>
                  <SelectItem value="newsletter">뉴스레터</SelectItem>
                  <SelectItem value="collect">콘텐츠 수집</SelectItem>
                  <SelectItem value="custom">기타</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">메모 (선택)</label>
            <Textarea placeholder="추가 메모..." value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="resize-none" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose} disabled={isSaving} className="cursor-pointer">취소</Button>
          <Button onClick={handleSave} disabled={isSaving} className="cursor-pointer">
            {isSaving ? <Spinner className="w-4 h-4 mr-1" /> : null}
            저장
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── 날짜 셀 ──────────────────────────────────────────────
function DayCell({
  day,
  year,
  month,
  events,
  isToday,
  isSelected,
  onClick,
}: {
  day: number;
  year: number;
  month: number;
  events: Doc<"calendarEvents">[];
  isToday: boolean;
  isSelected: boolean;
  onClick: () => void;
}) {
  const MAX_VISIBLE = 2;
  const visible = events.slice(0, MAX_VISIBLE);
  const overflow = events.length - MAX_VISIBLE;

  return (
    <div
      onClick={onClick}
      className={cn(
        "min-h-[80px] md:min-h-[100px] p-1.5 border-b border-r cursor-pointer transition-colors",
        isSelected ? "bg-primary/5" : "hover:bg-muted/50",
        isToday && "bg-primary/10"
      )}
    >
      <div className={cn(
        "w-6 h-6 flex items-center justify-center rounded-full text-sm font-medium mb-1",
        isToday ? "bg-primary text-primary-foreground" : "text-foreground"
      )}>
        {day}
      </div>
      <div className="space-y-0.5">
        {visible.map((ev) => (
          <div
            key={ev._id}
            className={cn(
              "flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium truncate",
              TYPE_CONFIG[ev.type].color,
              ev.status === "done" && "opacity-50 line-through"
            )}
          >
            {TYPE_CONFIG[ev.type].icon}
            <span className="truncate">{ev.title}</span>
          </div>
        ))}
        {overflow > 0 && (
          <p className="text-[10px] text-muted-foreground pl-1">+{overflow}개</p>
        )}
      </div>
    </div>
  );
}

// ── 선택된 날짜 이벤트 패널 ──────────────────────────────
function DayPanel({
  date,
  events,
  onAdd,
}: {
  date: string;
  events: Doc<"calendarEvents">[];
  onAdd: () => void;
}) {
  const toggleStatus = useMutation(api.calendar.update);
  const deleteEvent = useMutation(api.calendar.remove);

  const [displayDate] = date.split("T");
  const dateObj = new Date(displayDate + "T00:00:00");
  const label = `${dateObj.getMonth() + 1}월 ${dateObj.getDate()}일 (${DAYS_KO[dateObj.getDay()]})`;

  const handleToggle = async (ev: Doc<"calendarEvents">) => {
    await toggleStatus({ id: ev._id, status: ev.status === "done" ? "planned" : "done" });
  };

  const handleDelete = async (id: Doc<"calendarEvents">["_id"]) => {
    await deleteEvent({ id });
    toast.success("일정이 삭제되었습니다.");
  };

  return (
    <div className="border rounded-xl p-4 bg-card h-full">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-sm">{label}</h3>
        <Button size="sm" variant="ghost" onClick={onAdd} className="cursor-pointer h-7 px-2">
          <Plus className="w-4 h-4 mr-1" />추가
        </Button>
      </div>
      {events.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-6">일정이 없습니다</p>
      ) : (
        <div className="space-y-2">
          {events.map((ev) => (
            <div key={ev._id} className="flex items-start gap-2 group">
              <button onClick={() => handleToggle(ev)} className="mt-0.5 cursor-pointer flex-shrink-0">
                {ev.status === "done"
                  ? <CheckCircle2 className="w-4 h-4 text-primary" />
                  : <Circle className="w-4 h-4 text-muted-foreground" />
                }
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={cn(
                    "text-sm font-medium",
                    ev.status === "done" && "line-through text-muted-foreground"
                  )}>
                    {ev.title}
                  </span>
                  <span className={cn(
                    "inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium",
                    TYPE_CONFIG[ev.type].color
                  )}>
                    {TYPE_CONFIG[ev.type].icon}
                    {TYPE_CONFIG[ev.type].label}
                  </span>
                </div>
                {ev.note && <p className="text-xs text-muted-foreground mt-0.5">{ev.note}</p>}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="w-6 h-6 text-destructive opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer flex-shrink-0"
                onClick={() => handleDelete(ev._id)}
              >
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── 메인 캘린더 ───────────────────────────────────────────
function CalendarPageInner() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(formatDate(today.getFullYear(), today.getMonth(), today.getDate()));
  const [addOpen, setAddOpen] = useState(false);

  const yearMonth = `${year}-${String(month + 1).padStart(2, "0")}`;
  const events = useQuery(api.calendar.listByMonth, { yearMonth });

  const eventsByDate: Record<string, Doc<"calendarEvents">[]> = {};
  for (const ev of events ?? []) {
    if (!eventsByDate[ev.date]) eventsByDate[ev.date] = [];
    eventsByDate[ev.date].push(ev);
  }

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const prevMonth = () => {
    if (month === 0) { setYear(y => y - 1); setMonth(11); }
    else setMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (month === 11) { setYear(y => y + 1); setMonth(0); }
    else setMonth(m => m + 1);
  };

  const selectedEvents = eventsByDate[selectedDate] ?? [];

  // 이번 달 일정 요약
  const totalEvents = events?.length ?? 0;
  const doneEvents = events?.filter((e) => e.status === "done").length ?? 0;

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">콘텐츠 캘린더</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            SNS·뉴스레터·수집 일정을 한눈에 관리합니다
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="cursor-pointer">
          <Plus className="w-4 h-4 mr-2" />일정 추가
        </Button>
      </div>

      {/* 이번 달 요약 */}
      <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{year}년 {MONTHS_KO[month]}</span>
        <span>전체 {totalEvents}개</span>
        <span className="text-primary">완료 {doneEvents}개</span>
        {totalEvents > 0 && (
          <div className="flex-1 max-w-24 h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary rounded-full transition-all"
              style={{ width: `${(doneEvents / totalEvents) * 100}%` }}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* 캘린더 그리드 */}
        <div className="lg:col-span-3">
          {/* 월 네비게이션 */}
          <div className="flex items-center justify-between mb-2">
            <Button variant="ghost" size="icon" onClick={prevMonth} className="cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="font-semibold text-sm">{year}년 {MONTHS_KO[month]}</span>
            <Button variant="ghost" size="icon" onClick={nextMonth} className="cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {/* 요일 헤더 */}
          <div className="grid grid-cols-7 border-t border-l rounded-t-lg overflow-hidden">
            {DAYS_KO.map((d, i) => (
              <div
                key={d}
                className={cn(
                  "py-2 text-center text-xs font-medium border-b border-r bg-muted/50",
                  i === 0 && "text-red-500",
                  i === 6 && "text-blue-500"
                )}
              >
                {d}
              </div>
            ))}
          </div>

          {/* 날짜 셀 */}
          <div className="grid grid-cols-7 border-l rounded-b-lg overflow-hidden">
            {/* 빈 셀 */}
            {Array.from({ length: firstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[80px] md:min-h-[100px] border-b border-r bg-muted/20" />
            ))}
            {/* 날짜 셀 */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const dateStr = formatDate(year, month, day);
              const isToday =
                day === today.getDate() &&
                month === today.getMonth() &&
                year === today.getFullYear();
              return (
                <DayCell
                  key={day}
                  day={day}
                  year={year}
                  month={month}
                  events={eventsByDate[dateStr] ?? []}
                  isToday={isToday}
                  isSelected={selectedDate === dateStr}
                  onClick={() => setSelectedDate(dateStr)}
                />
              );
            })}
          </div>
        </div>

        {/* 선택된 날짜 패널 */}
        <div className="lg:col-span-1">
          <DayPanel
            date={selectedDate}
            events={selectedEvents}
            onAdd={() => setAddOpen(true)}
          />

          {/* 범례 */}
          <div className="mt-4 space-y-1.5 p-3 border rounded-xl bg-card">
            <p className="text-xs font-medium text-muted-foreground mb-2">범례</p>
            {(Object.keys(TYPE_CONFIG) as EventType[]).map((type) => (
              <div key={type} className="flex items-center gap-2">
                <span className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium",
                  TYPE_CONFIG[type].color
                )}>
                  {TYPE_CONFIG[type].icon}
                  {TYPE_CONFIG[type].label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <AddEventDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        defaultDate={selectedDate}
      />
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Authenticated>
      <CalendarPageInner />
    </Authenticated>
  );
}
