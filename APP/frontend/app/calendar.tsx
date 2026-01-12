import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { Calendar } from "react-native-calendars";
import { router } from "expo-router";
import { format, parseISO } from "date-fns";

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Task {
  id: string;
  title: string;
  description: string;
  datetime: string;
  recurring: string;
  completed: boolean;
  enabled: boolean;
}

export default function CalendarScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [markedDates, setMarkedDates] = useState<any>({});

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/tasks`);
      if (response.ok) {
        const data = await response.json();
        setTasks(data);
        markTaskDates(data);
      }
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  const markTaskDates = (tasksList: Task[]) => {
    const marked: any = {};

    tasksList.forEach((task) => {
      const dateKey = format(parseISO(task.datetime), "yyyy-MM-dd");
      marked[dateKey] = {
        marked: true,
        dotColor: task.completed ? "#888" : "#4CAF50",
      };
    });

    setMarkedDates(marked);
  };

  const getTasksForDate = (date: string) =>
    tasks.filter(
      (task) =>
        format(parseISO(task.datetime), "yyyy-MM-dd") === date
    );

  const selectedTasks = selectedDate ? getTasksForDate(selectedDate) : [];

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Calendar</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        <Calendar
          theme={{
            calendarBackground: "#1a1a1a",
            dayTextColor: "#fff",
            textDisabledColor: "#555",
            monthTextColor: "#fff",
            textSectionTitleColor: "#888",
            todayTextColor: "#4CAF50",
            selectedDayBackgroundColor: "#4CAF50",
            selectedDayTextColor: "#fff",
            arrowColor: "#4CAF50",
          }}
          markedDates={{
            ...markedDates,
            [selectedDate]: {
              ...(markedDates[selectedDate] || {}),
              selected: true,
              selectedColor: "#4CAF50",
            },
          }}
          onDayPress={(day) => setSelectedDate(day.dateString)}
        />

        {selectedDate && (
          <View style={styles.tasksSection}>
            <Text style={styles.sectionTitle}>
              Tasks for {format(parseISO(selectedDate), "MMMM dd, yyyy")}
            </Text>

            {selectedTasks.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={48} color="#555" />
                <Text style={styles.emptyText}>No tasks for this date</Text>
              </View>
            ) : (
              selectedTasks.map((task) => (
                <TouchableOpacity
                  key={task.id}
                  style={[
                    styles.taskCard,
                    task.completed && styles.taskCardCompleted,
                  ]}
                  onPress={() =>
                    router.push(`/edit-task?id=${task.id}`)
                  }
                >
                  <View style={styles.taskLeft}>
                    <Text
                      style={[
                        styles.taskTitle,
                        task.completed && styles.taskTitleCompleted,
                      ]}
                    >
                      {task.title}
                    </Text>
                    <View style={styles.taskTimeRow}>
                      <Ionicons name="time-outline" size={14} color="#888" />
                      <Text style={styles.taskTime}>
                        {format(parseISO(task.datetime), "hh:mm a")}
                      </Text>
                      {task.recurring !== "none" && (
                        <>
                          <Ionicons
                            name="repeat-outline"
                            size={14}
                            color="#888"
                            style={{ marginLeft: 12 }}
                          />
                          <Text style={styles.taskTime}>
                            {task.recurring}
                          </Text>
                        </>
                      )}
                    </View>
                  </View>

                  {task.completed && (
                    <Ionicons
                      name="checkmark-circle"
                      size={24}
                      color="#4CAF50"
                    />
                  )}
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {!selectedDate && (
          <View style={styles.instructionBox}>
            <Ionicons
              name="information-circle-outline"
              size={24}
              color="#4CAF50"
            />
            <Text style={styles.instructionText}>
              Tap on a date to view tasks
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 20,
    backgroundColor: "#111",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: "#fff",
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  tasksSection: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 16,
  },
  taskCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  taskCardCompleted: {
    borderColor: "#4CAF50",
    opacity: 0.7,
  },
  taskLeft: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#fff",
    marginBottom: 6,
  },
  taskTitleCompleted: {
    textDecorationLine: "line-through",
    color: "#888",
  },
  taskTimeRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  taskTime: {
    fontSize: 14,
    color: "#888",
    marginLeft: 6,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: "#666",
    marginTop: 12,
  },
  instructionBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1a3a1a",
    borderRadius: 12,
    padding: 16,
    margin: 20,
    borderWidth: 1,
    borderColor: "#4CAF50",
  },
  instructionText: {
    fontSize: 16,
    color: "#4CAF50",
    marginLeft: 12,
  },
});
