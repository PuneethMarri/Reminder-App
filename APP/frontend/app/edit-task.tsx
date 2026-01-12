import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Task {
  id: string;
  title: string;
  description: string;
  datetime: string;
  completed: boolean;
  recurring: string;
}

export default function CalendarScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/tasks`);
      if (response.ok) {
        const data = await response.json();
        setTasks(data);
      } else {
        Alert.alert("Error", "Failed to load tasks");
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
      Alert.alert("Error", "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  // Group tasks by date (YYYY-MM-DD)
  const groupedTasks = tasks.reduce((acc: Record<string, Task[]>, task) => {
    const dateKey = new Date(task.datetime).toDateString();
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(task);
    return acc;
  }, {});

  const dates = Object.keys(groupedTasks).sort(
    (a, b) => new Date(a).getTime() - new Date(b).getTime()
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#4CAF50" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Calendar</Text>
        <TouchableOpacity onPress={() => router.push("/add-task")}>
          <Ionicons name="add-circle-outline" size={26} color="#4CAF50" />
        </TouchableOpacity>
      </View>

      {dates.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>No tasks scheduled</Text>
        </View>
      ) : (
        <FlatList
          data={dates}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.list}
          renderItem={({ item: date }) => (
            <View style={styles.dateSection}>
              <Text style={styles.dateTitle}>{date}</Text>

              {groupedTasks[date].map((task) => {
                const time = new Date(task.datetime).toLocaleTimeString(
                  "en-US",
                  { hour: "2-digit", minute: "2-digit" }
                );

                return (
                  <TouchableOpacity
                    key={task.id}
                    style={[
                      styles.taskCard,
                      task.completed && styles.taskCompleted,
                    ]}
                    onPress={() =>
                      router.push({
                        pathname: "/edit-task",
                        params: { id: task.id },
                      })
                    }
                  >
                    <View style={styles.taskInfo}>
                      <Text
                        style={[
                          styles.taskTitle,
                          task.completed && styles.taskTitleCompleted,
                        ]}
                      >
                        {task.title}
                      </Text>
                      <Text style={styles.taskTime}>{time}</Text>
                    </View>

                    {task.completed && (
                      <Ionicons
                        name="checkmark-circle"
                        size={22}
                        color="#4CAF50"
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 20,
    backgroundColor: "#111",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#fff",
  },
  list: {
    padding: 20,
  },
  dateSection: {
    marginBottom: 28,
  },
  dateTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 12,
  },
  taskCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  taskCompleted: {
    opacity: 0.6,
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
  },
  taskTitleCompleted: {
    textDecorationLine: "line-through",
    color: "#aaa",
  },
  taskTime: {
    marginTop: 4,
    fontSize: 14,
    color: "#888",
  },
  emptyText: {
    color: "#777",
    fontSize: 16,
  },
});
