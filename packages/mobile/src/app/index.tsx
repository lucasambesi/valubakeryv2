import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLOR } from "@valubakery/shared/design/tokens";
import { apiFetch } from "@/lib/api";

type Health = { ok: boolean; service: string };

export default function HomeScreen() {
  const [status, setStatus] = useState("conectando al backend…");

  useEffect(() => {
    apiFetch<Health>("/api/health").then((r) => {
      setStatus(
        r.ok ? `backend OK · ${r.data.service}` : `sin backend (${r.error})`,
      );
    });
  }, []);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: COLOR.appBg }]}>
      <View style={styles.center}>
        <View style={[styles.logo, { backgroundColor: COLOR.primary }]}>
          <Text style={styles.logoTxt}>V</Text>
        </View>
        <Text style={[styles.title, { color: COLOR.ink }]}>ValuBakery</Text>
        <Text style={[styles.sub, { color: COLOR.inkSoft }]}>{status}</Text>
        <Text style={[styles.tag, { color: COLOR.muted }]}>
          tokens “Dulce v2” desde @valubakery/shared ✓
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  logoTxt: { color: "#FBC9DF", fontSize: 28, fontWeight: "800" },
  title: { fontSize: 28, fontWeight: "800" },
  sub: { fontSize: 14, fontWeight: "600" },
  tag: { fontSize: 11, marginTop: 6 },
});
