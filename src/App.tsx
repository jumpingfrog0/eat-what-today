import { useEffect, useMemo, useState } from "react";
import { createDraw, getMealLabel, getSlotPool, resolveMealType } from "./lib/draw";
import { readHistory, writeHistory } from "./lib/storage";
import type { DrawResult, MealMode, RecipeCategory } from "./types";

const mealOptions: Array<{ value: MealMode; label: string }> = [
  { value: "auto", label: "自动判断" },
  { value: "breakfast", label: "早餐" },
  { value: "lunch", label: "午餐" },
  { value: "dinner", label: "晚餐" },
];

const slotMeta: Array<{ key: RecipeCategory; label: string }> = [
  { key: "staple", label: "主食" },
  { key: "meat", label: "肉" },
  { key: "vegetable", label: "菜" },
  { key: "soup", label: "汤" },
];

const slotResultKey = {
  staple: "staple",
  meat: "meat",
  vegetable: "vegetable",
  soup: "soup",
} as const;

export default function App() {
  const [mealMode, setMealMode] = useState<MealMode>("auto");
  const [soupEnabled, setSoupEnabled] = useState(true);
  const [result, setResult] = useState<DrawResult | null>(null);
  const [history, setHistory] = useState<DrawResult[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [rollingNames, setRollingNames] = useState<Record<RecipeCategory, string>>({
    staple: "等待抽签",
    meat: "等待抽签",
    vegetable: "等待抽签",
    soup: "等待抽签",
  });
  const [now, setNow] = useState(new Date());

  const mealType = useMemo(() => resolveMealType(mealMode, now), [mealMode, now]);

  useEffect(() => {
    setHistory(readHistory());
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  function draw() {
    if (isDrawing) {
      return;
    }

    setIsDrawing(true);
    setResult(null);

    const pools = Object.fromEntries(
      slotMeta.map((slot) => [slot.key, getSlotPool(slot.key, mealType, soupEnabled)]),
    ) as Record<RecipeCategory, string[]>;

    const rollTimer = window.setInterval(() => {
      setRollingNames({
        staple: pickDisplayName(pools.staple),
        meat: pickDisplayName(pools.meat),
        vegetable: pickDisplayName(pools.vegetable),
        soup: pickDisplayName(pools.soup),
      });
    }, 90);

    window.setTimeout(() => {
      window.clearInterval(rollTimer);
      const nextResult = createDraw(mealMode, soupEnabled);
      const nextHistory = [nextResult, ...history].slice(0, 20);
      setResult(nextResult);
      setHistory(nextHistory);
      writeHistory(nextHistory);
      setRollingNames({
        staple: nextResult.staple?.name ?? "未抽到",
        meat: nextResult.meat?.name ?? "不强制",
        vegetable: nextResult.vegetable?.name ?? "未抽到",
        soup: nextResult.soup?.name ?? "不要汤",
      });
      setIsDrawing(false);
    }, 1300);
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <h1>今天吃什么</h1>
          <p>{formatDate(now)} · 当前餐段：{getMealLabel(mealType)}</p>
        </div>
        <div className="recipe-count">菜品库 {history.length ? "已记录" : "待抽签"}</div>
      </header>

      <section className="workspace">
        <section className="draw-panel" aria-label="抽签控制">
          <div className="controls">
            <div className="segmented" role="tablist" aria-label="餐段选择">
              {mealOptions.map((option) => (
                <button
                  key={option.value}
                  className={mealMode === option.value ? "active" : ""}
                  type="button"
                  onClick={() => setMealMode(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <label className="switch">
              <input
                type="checkbox"
                checked={soupEnabled}
                onChange={(event) => setSoupEnabled(event.target.checked)}
              />
              <span />
              要汤
            </label>
          </div>

          <div className="action-row">
            <button className="primary-button" type="button" onClick={draw} disabled={isDrawing}>
              {isDrawing ? "抽签中" : "抽一签"}
            </button>
            <button className="ghost-button" type="button" onClick={draw} disabled={isDrawing}>
              再抽一次
            </button>
          </div>

          <section className={`result-panel ${isDrawing ? "drawing" : ""}`} aria-label="本次结果">
            <div className="section-heading">
              <div>
                <span>本次结果</span>
                <strong>{result ? getMealLabel(result.mealType) : getMealLabel(mealType)}</strong>
              </div>
              <small>{getStatusText(result, isDrawing, mealType)}</small>
            </div>

            <div className="slot-grid">
              {slotMeta.map((slot) => {
                const recipe = result?.[slotResultKey[slot.key]];
                const value = isDrawing ? rollingNames[slot.key] : recipe?.name ?? getEmptyText(slot.key, soupEnabled, mealType);

                return (
                  <article className="slot-card" key={slot.key}>
                    <span>{slot.label}</span>
                    <strong>{value}</strong>
                    <small>{recipe?.ingredients || getHintText(slot.key, soupEnabled, mealType)}</small>
                  </article>
                );
              })}
            </div>

            <div className="motion-strip" aria-label="抽签状态">
              <StateStep label="待抽" active={!isDrawing && !result} />
              <StateStep label="抽签中" active={isDrawing} />
              <StateStep label="已出签" active={!isDrawing && Boolean(result)} />
            </div>

            {result?.notes.length ? (
              <div className="notes">{result.notes.join(" · ")}</div>
            ) : null}
          </section>
        </section>

        <aside className="history-panel" aria-label="抽签历史">
          <div className="section-heading">
            <div>
              <span>抽签历史</span>
              <strong>最近 20 次</strong>
            </div>
          </div>

          <div className="history-list">
            {history.length === 0 ? (
              <div className="empty-state">还没有记录</div>
            ) : (
              history.map((item, index) => (
                <article className={`history-item ${index === 0 ? "latest" : ""}`} key={item.id}>
                  <div>
                    <time>{formatTime(item.createdAt)}</time>
                    <span>{getMealLabel(item.mealType)}</span>
                  </div>
                  <p>{summarizeResult(item)}</p>
                </article>
              ))
            )}
          </div>
        </aside>
      </section>
    </main>
  );
}

function StateStep({ label, active }: { label: string; active: boolean }) {
  return (
    <div className={active ? "state-step active" : "state-step"}>
      <span />
      {label}
    </div>
  );
}

function pickDisplayName(items: string[]) {
  return items[Math.floor(Math.random() * items.length)] ?? "暂无菜品";
}

function getEmptyText(slot: RecipeCategory, soupEnabled: boolean, mealType: string) {
  if (slot === "meat" && mealType === "breakfast") {
    return "不强制";
  }

  if (slot === "soup" && !soupEnabled) {
    return "不要汤";
  }

  return "等待抽签";
}

function getHintText(slot: RecipeCategory, soupEnabled: boolean, mealType: MealMode) {
  if (slot === "meat" && mealType === "breakfast") {
    return "早餐可跳过";
  }

  if (slot === "soup" && !soupEnabled) {
    return "已关闭";
  }

  return "从菜品库抽取";
}

function getStatusText(result: DrawResult | null, isDrawing: boolean, mealType: string) {
  if (isDrawing) {
    return "菜名滚动中";
  }

  if (!result) {
    return "准备就绪";
  }

  return mealType === "breakfast" ? "已满足早餐搭配" : "已满足正餐搭配";
}

function summarizeResult(result: DrawResult) {
  const parts = [
    result.staple?.name,
    result.meat?.name,
    result.vegetable?.name,
    result.soupEnabled ? result.soup?.name : "无汤",
  ].filter(Boolean);

  return parts.join(" / ");
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatTime(value: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}
