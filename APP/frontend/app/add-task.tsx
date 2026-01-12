import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Platform,
  Alert,
  KeyboardAvoidingView,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router } from "expo-router";

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export default function AddTask() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [recurring, setRecurring] = useState("none");
  const [saving, setSaving] = useState(false);

  const recurringOptions = [
    { value: "none", label: "One-time", icon: "calendar-outline" },
    { value: "daily", label: "Daily", icon: "repeat-outline" },
    { value: "weekly", label: "Weekly", icon: "calendar" },
    { value: "monthly", label: "Monthly", icon: "calendar-sharp" },
  ];

  const handleDateChange = (_: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) setDate(selectedDate);
  };

  const handleTimeChange = (_: any, selectedTime?: Date) => {
    setShowTimePicker(false);
    if (selectedTime) setTime(selectedTime);
  };

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert("Error", "Please enter a task title");
      return;
    }

    const taskDateTime = new Date(date);
    taskDateTime.setHours(time.getHours());
    taskDateTime.setMinutes(time.getMinutes());
    taskDateTime.setSeconds(0);

    if (taskDateTime < new Date()) {
      Alert.alert("Invalid Time", "Please select a future date and time");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          datetime: taskDateTime.toISOString(),
          recurring,
          completed: false,
          enabled: true,
        }),
      });

      if (response.ok) {
        Alert.alert("Success", "Task created successfully!", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } else {
        Alert.alert("Error", "Failed to create task");
      }
    } catch (error) {
      Alert.alert("Error", "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Task</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.label}>Task Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Take medicine"
            placeholderTextColor="#666"
            value={title}
            onChangeText={setTitle}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Add details..."
            placeholderTextColor="#666"
            value={description}
            onChangeText={setDescription}
            multiline
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Date</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar-outline" size={20} color="#4CAF50" />
            <Text style={styles.dateText}>{date.toDateString()}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Time</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowTimePicker(true)}
          >
            <Ionicons name="time-outline" size={20} color="#4CAF50" />
            <Text style={styles.dateText}>
              {time.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Repeat</Text>
          <View style={styles.recurringRow}>
            {recurringOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.recurringItem,
                  recurring === opt.value && styles.recurringActive,
                ]}
                onPress={() => setRecurring(opt.value)}
              >
                <Ionicons
                  name={opt.icon as any}
                  size={20}
                  color={recurring === opt.value ? "#fff" : "#888"}
                />
                <Text
                  style={[
                    styles.recurringText,
                    recurring === opt.value && { color: "#fff" },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveText}>
            {saving ? "Creating..." : "Create Task"}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          minimumDate={new Date()}
          onChange={handleDateChange}
        />
      )}

      {showTimePicker && (
        <DateTimePicker
          value={time}
          mode="time"
          onChange={handleTimeChange}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0a0a0a" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: Platform.OS === "ios" ? 60 : 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: "#111",
  },
  headerTitle: { color: "#fff", fontSize: 20, fontWeight: "600" },
  content: { padding: 20 },
  section: { marginBottom: 20 },
  label: { color: "#fff", marginBottom: 8, fontWeight: "600" },
  input: {
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    color: "#fff",
  },
  textArea: { height: 90 },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
    padding: 16,
    borderRadius: 12,
  },
  dateText: { color: "#fff", marginLeft: 12 },
  recurringRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  recurringItem: {
    flex: 1,
    minWidth: "45%",
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#1a1a1a",
    alignItems: "center",
  },
  recurringActive: { backgroundColor: "#4CAF50" },
  recurringText: { marginTop: 6, color: "#888", fontWeight: "600" },
  saveButton: {
    backgroundColor: "#4CAF50",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 30,
  },
  saveText: { color: "#fff", fontSize: 18, fontWeight: "600" },
});
