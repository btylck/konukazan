import { topicTasks } from "../data/lessons";
import { getSubjectTopics } from "../data/topics";

export function topicProgress(state, topicId) {
  const completedTasks = Array.isArray(state?.completedTasks) ? state.completedTasks : [];
  const done = completedTasks.filter((task) => task.startsWith(`${topicId}:`)).length;
  return Math.min(100, Math.round((done / topicTasks.length) * 100));
}

export function isTopicUnlocked(state, topic) {
  if (topic.order === 1) return true;
  const previous = getSubjectTopics(topic.subjectId).find((item) => item.order === topic.order - 1);
  const completedTopics = Array.isArray(state?.completedTopics) ? state.completedTopics : [];
  return previous ? completedTopics.includes(previous.id) : true;
}

export function previousTopicName(topic, topics) {
  return topics.find((item) => item.subjectId === topic.subjectId && item.order === topic.order - 1)?.name;
}
