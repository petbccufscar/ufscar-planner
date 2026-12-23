import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button, Dialog, Portal, useTheme } from "react-native-paper";

function pad2(n) {
  return String(n).padStart(2, "0");
}

function getBaseDate(date) {
  return date instanceof Date && !isNaN(date.getTime()) ? date : new Date();
}

function formatLocalDate(date) {
  return (
    `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-` +
    `${pad2(date.getDate())}`
  );
}

function formatLocalTime(date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function formatLocalDateTime(date) {
  return `${formatLocalDate(date)}T${formatLocalTime(date)}`;
}

function formatInputValue(date, mode) {
  const base = getBaseDate(date);
  if (mode === "time") return formatLocalTime(base);
  if (mode === "datetime") return formatLocalDateTime(base);
  return formatLocalDate(base);
}

function parseInputValue(value, mode, baseDate) {
  if (!value) return null;
  const base = getBaseDate(baseDate);

  if (mode === "time") {
    const parts = value.split(":").map(Number);
    if (parts.length < 2 || parts.some(isNaN)) return null;
    const next = new Date(base.getTime());
    next.setHours(parts[0], parts[1], 0, 0);
    return next;
  }

  if (mode === "date") {
    const parts = value.split("-").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(
      parts[0],
      parts[1] - 1,
      parts[2],
      base.getHours(),
      base.getMinutes(),
      0,
      0,
    );
  }

  const [datePart, timePart] = value.split("T");
  if (!datePart || !timePart) return null;
  const dateParts = datePart.split("-").map(Number);
  const timeParts = timePart.split(":").map(Number);
  if (
    dateParts.length !== 3 ||
    timeParts.length < 2 ||
    dateParts.some(isNaN) ||
    timeParts.some(isNaN)
  ) {
    return null;
  }
  return new Date(
    dateParts[0],
    dateParts[1] - 1,
    dateParts[2],
    timeParts[0],
    timeParts[1],
    0,
    0,
  );
}

function getInputType(mode) {
  if (mode === "time") return "time";
  if (mode === "datetime") return "datetime-local";
  return "date";
}

function getDefaultTitle(mode) {
  if (mode === "time") return "Escolha uma hora";
  if (mode === "datetime") return "Escolha uma data/hora";
  return "Escolha uma data";
}

export default function DateTimePickerModal({
  isVisible,
  mode = "date",
  date,
  onConfirm,
  onCancel,
  onHide,
  cancelTextIOS = "Cancelar",
  confirmTextIOS = "Confirmar",
  headerTextIOS,
}) {
  const theme = useTheme();
  const colors = theme.colors;
  const [inputValue, setInputValue] = useState(
    () => formatInputValue(date, mode),
  );

  useEffect(() => {
    if (isVisible) {
      setInputValue(formatInputValue(date, mode));
    }
  }, [isVisible, date, mode]);

  function handleCancel() {
    onCancel?.();
    onHide?.();
  }

  function handleConfirm() {
    const parsed = parseInputValue(inputValue, mode, date);
    if (parsed instanceof Date && !isNaN(parsed.getTime())) {
      onConfirm?.(parsed);
      onHide?.();
    } else {
      handleCancel();
    }
  }

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: 12,
    fontSize: 16,
    borderRadius: 8,
    border: `1px solid ${colors.outline}`,
    backgroundColor: colors.surface,
    color: colors.onSurface,
    colorScheme: theme.dark ? "dark" : "light",
  };

  return (
    <Portal>
      <Dialog
        visible={Boolean(isVisible)}
        onDismiss={handleCancel}
        style={{ backgroundColor: colors.dialog || colors.surface }}
      >
        <Dialog.Title style={{ color: colors.onSurface }}>
          {headerTextIOS || getDefaultTitle(mode)}
        </Dialog.Title>
        <Dialog.Content>
          <View style={styles.inputContainer}>
            <input
              type={getInputType(mode)}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              style={inputStyle}
            />
          </View>
          {!inputValue &&
            <Text style={{ color: colors.error, marginTop: 8 }}>
              Selecione um valor válido.
            </Text>
          }
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={handleCancel}>{cancelTextIOS}</Button>
          <Button onPress={handleConfirm}>{confirmTextIOS}</Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  inputContainer: {
    width: "100%",
  },
});
