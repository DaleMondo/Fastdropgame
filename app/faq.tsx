import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";

import { GameText } from "@/components/game-text";
import { ScreenContainer } from "@/components/screen-container";

type FaqItem = {
  question: string;
  answer: string;
};
type FaqFeedback = "up" | "down";

const gameplayFaq: FaqItem[] = [
  {
    question: "What is the goal?",
    answer:
      "Keep the football dropping through the gaps while the world scrolls upward. Stay near the bottom of the screen, collect power-ups, and survive as long as possible to build your score.",
  },
  {
    question: "Can the ball die by falling?",
    answer:
      "No. Falling through a gap is the safe move. The run ends only when the ball gets too high and reaches the danger line.",
  },
  {
    question: "How do I steer?",
    answer:
      "On a phone with motion sensors, tilt left and right. If motion input is unavailable, Fast Drop automatically switches to arrow controls. In the browser, use the on-screen arrows.",
  },
  {
    question: "What do the collectibles do?",
    answer:
      "Speed makes the ball smaller and faster, clearance removes four ledges, slow-down reduces screen speed for five seconds, and the bomb clears the ledges for one second so you can drop through.",
  },
  {
    question: "How does scoring work?",
    answer:
      "You earn points while you stay alive and receive extra points from collectibles. Banked points persist between runs and can be spent in the Ball Shop.",
  },
];

const installationFaq: FaqItem[] = [
  {
    question: "Do I need an account to play?",
    answer:
      "No. Guest play is available immediately. Sign in only when you want permanent account score sync and access to your owner account features.",
  },
  {
    question: "Where can I play Fast Drop?",
    answer:
      "The web version runs in a modern mobile or desktop browser. The Expo mobile build is prepared for Android and iOS distribution.",
  },
  {
    question: "Will my progress be saved?",
    answer:
      "Your local best score, banked points, selected ball, and settings are saved on the device. Signed-in scores can also sync to the global leaderboard.",
  },
];

const troubleshootingFaq: FaqItem[] = [
  {
    question: "The ball is not moving. What should I do?",
    answer:
      "Tap the control pill during a run to switch to arrows. On mobile, confirm that motion permissions are enabled and try calibrating tilt in Settings. Restarting the run also resets the controls safely.",
  },
  {
    question: "The page looks too tall or I cannot reach the bottom.",
    answer:
      "Use the page scroll gesture. Fast Drop's long screens, including the FAQ and owner dashboard, are designed to scroll on smaller displays.",
  },
  {
    question: "Why is there no sound?",
    answer:
      "Check the Music and Sound Effects options in Settings, then check your device volume and silent mode. Browser autoplay rules may require the first sound to follow a tap.",
  },
  {
    question: "My score is not on the global board.",
    answer:
      "Guest scores can still submit, but a network interruption may delay the update. Check your connection and revisit Leaderboard. Sign in to keep score history tied to your account across devices.",
  },
];

const allFaqItems = [...gameplayFaq, ...installationFaq, ...troubleshootingFaq];

function FaqSection({
  title,
  items,
  expandedQuestions,
  onToggleQuestion,
  feedbackByQuestion,
  onFeedback,
}: {
  title: string;
  items: FaqItem[];
  expandedQuestions: Set<string>;
  onToggleQuestion: (question: string) => void;
  feedbackByQuestion: Record<string, FaqFeedback | undefined>;
  onFeedback: (question: string, feedback: FaqFeedback) => void;
}) {

  return (
    <View style={styles.sectionCard}>
      <GameText style={styles.sectionTitle}>{title}</GameText>
      {items.map((item, index) => {
        const isExpanded = expandedQuestions.has(item.question);

        return (
          <View
            key={item.question}
            style={[styles.faqItem, index === items.length - 1 && styles.lastFaqItem]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isExpanded }}
              onPress={() => onToggleQuestion(item.question)}
              style={({ pressed }) => [styles.questionRow, pressed && styles.questionRowPressed]}
            >
              <GameText style={styles.question}>{item.question}</GameText>
              <GameText style={styles.chevron}>{isExpanded ? "−" : "+"}</GameText>
            </Pressable>
            {isExpanded ? (
              <>
                <GameText style={styles.answer}>{item.answer}</GameText>
                <View style={styles.feedbackRow}>
                  <GameText style={styles.feedbackPrompt}>Was this helpful?</GameText>
                  <View style={styles.feedbackButtons}>
                    {(["up", "down"] as const).map((feedback) => {
                      const isSelected = feedbackByQuestion[item.question] === feedback;
                      return (
                        <Pressable
                          key={feedback}
                          accessibilityRole="button"
                          accessibilityLabel={
                            feedback === "up"
                              ? "Thumbs up: helpful"
                              : "Thumbs down: not helpful"
                          }
                          accessibilityState={{ selected: isSelected }}
                          onPress={() => onFeedback(item.question, feedback)}
                          style={({ pressed }) => [
                            styles.feedbackButton,
                            isSelected && styles.feedbackButtonSelected,
                            pressed && styles.questionRowPressed,
                          ]}
                        >
                          <GameText style={styles.feedbackIcon}>
                            {feedback === "up" ? "👍" : "👎"}
                          </GameText>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export default function FaqScreen() {
  const [expandedQuestions, setExpandedQuestions] = useState<Set<string>>(new Set());
  const [feedbackByQuestion, setFeedbackByQuestion] = useState<
    Record<string, FaqFeedback | undefined>
  >({});

  const toggleQuestion = (question: string) => {
    setExpandedQuestions((current) => {
      const next = new Set(current);
      if (next.has(question)) {
        next.delete(question);
      } else {
        next.add(question);
      }
      return next;
    });
  };

  const expandAll = () => setExpandedQuestions(new Set(allFaqItems.map((item) => item.question)));
  const collapseAll = () => setExpandedQuestions(new Set());
  const setFeedback = (question: string, feedback: FaqFeedback) => {
    setFeedbackByQuestion((current) => ({ ...current, [question]: feedback }));
  };

  return (
    <ScreenContainer
      edges={["top", "bottom", "left", "right"]}
      containerClassName="bg-[#101936]"
      safeAreaClassName="bg-[#101936]"
    >
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <GameText style={styles.backText}>←</GameText>
          </Pressable>
          <View style={styles.headerCopy}>
            <GameText style={styles.kicker}>FAST DROP · PIT STOP</GameText>
            <GameText style={styles.title}>FAQ</GameText>
          </View>
          <View style={styles.badge}>
            <GameText style={styles.badgeText}>HELP</GameText>
          </View>
        </View>

        <GameText style={styles.intro}>
          Quick answers for the fastest drop. Learn the rules, get installed,
          and get back in the run.
        </GameText>

        <View style={styles.bulkActions}>
          <Pressable
            accessibilityRole="button"
            onPress={expandAll}
            style={({ pressed }) => [styles.bulkButton, pressed && styles.questionRowPressed]}
          >
            <GameText style={styles.bulkButtonText}>EXPAND ALL</GameText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={collapseAll}
            style={({ pressed }) => [styles.bulkButton, pressed && styles.questionRowPressed]}
          >
            <GameText style={styles.bulkButtonText}>COLLAPSE ALL</GameText>
          </Pressable>
        </View>

        <FaqSection
          title="GAMEPLAY"
          items={gameplayFaq}
          expandedQuestions={expandedQuestions}
          onToggleQuestion={toggleQuestion}
          feedbackByQuestion={feedbackByQuestion}
          onFeedback={setFeedback}
        />
        <FaqSection
          title="INSTALLATION & SAVES"
          items={installationFaq}
          expandedQuestions={expandedQuestions}
          onToggleQuestion={toggleQuestion}
          feedbackByQuestion={feedbackByQuestion}
          onFeedback={setFeedback}
        />
        <FaqSection
          title="TROUBLESHOOTING"
          items={troubleshootingFaq}
          expandedQuestions={expandedQuestions}
          onToggleQuestion={toggleQuestion}
          feedbackByQuestion={feedbackByQuestion}
          onFeedback={setFeedback}
        />

        <Pressable onPress={() => router.back()} style={styles.primaryButton}>
          <GameText style={styles.primaryText}>BACK TO FAST DROP</GameText>
          <GameText style={styles.primaryArrow}>→</GameText>
        </Pressable>

        <GameText style={styles.footer}>
          FAST DROP · ONE WAY DOWN · DALE CROSSLAND™ CREATION
        </GameText>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#101936" },
  content: { padding: 20, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 16,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: "#FFFFFF22",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1B2750",
  },
  backText: { color: "#FFF4D6", fontSize: 25, fontWeight: "800" },
  headerCopy: { flex: 1 },
  kicker: {
    color: "#B8F34A",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 2,
  },
  title: {
    color: "#FFF4D6",
    fontSize: 32,
    fontWeight: "900",
    letterSpacing: -0.5,
    marginTop: 4,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 7,
    backgroundColor: "#31B7FF22",
    borderWidth: 1,
    borderColor: "#31B7FF66",
  },
  badgeText: {
    color: "#5BE7FF",
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  intro: {
    color: "#A8B2D8",
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 16,
  },
  bulkActions: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  bulkButton: {
    flex: 1,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#31B7FF18",
    borderWidth: 1,
    borderColor: "#31B7FF66",
    paddingHorizontal: 8,
  },
  bulkButtonText: {
    color: "#5BE7FF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  sectionCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    backgroundColor: "#1B2750F2",
    borderWidth: 1,
    borderColor: "#FFFFFF18",
  },
  sectionTitle: {
    color: "#31B7FF",
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 1.7,
    marginBottom: 4,
  },
  faqItem: {
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#FFFFFF18",
  },
  lastFaqItem: { borderBottomWidth: 0 },
  questionRow: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 8,
  },
  questionRowPressed: { opacity: 0.72 },
  question: {
    flex: 1,
    color: "#FFE45E",
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "900",
  },
  chevron: {
    color: "#5BE7FF",
    fontSize: 22,
    lineHeight: 24,
    fontWeight: "900",
    width: 24,
    textAlign: "center",
  },
  answer: {
    color: "#D9E0FF",
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 10,
  },
  feedbackRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 10,
  },
  feedbackPrompt: {
    color: "#A8B2D8",
    fontSize: 11,
    fontWeight: "800",
  },
  feedbackButtons: { flexDirection: "row", gap: 8 },
  feedbackButton: {
    width: 34,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#101936AA",
    borderWidth: 1,
    borderColor: "#FFFFFF22",
  },
  feedbackButtonSelected: {
    backgroundColor: "#31B7FF44",
    borderColor: "#5BE7FF",
  },
  feedbackIcon: { fontSize: 15 },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    borderRadius: 16,
    backgroundColor: "#FF6B5E",
    paddingVertical: 15,
    marginTop: 4,
  },
  primaryText: {
    color: "#101936",
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  primaryArrow: { color: "#101936", fontSize: 20, fontWeight: "900" },
  footer: {
    color: "#7E8AB5",
    fontSize: 9,
    letterSpacing: 1,
    textAlign: "center",
    marginTop: 18,
  },
});
