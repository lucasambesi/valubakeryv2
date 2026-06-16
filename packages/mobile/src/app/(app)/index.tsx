import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { COLOR } from "@valubakery/shared/design/tokens";
import { apiFetch } from "@/lib/api";
import { useSession } from "@/lib/session";

type Health = { ok: boolean; service: string };

export default function HomeScreen() {
  const { user, signOut } = useSession();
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
        <Text style={[styles.title, { color: COLOR.ink }]}>
          Hola, {user?.username ?? "repostera"}
        </Text>
        <Text style={[styles.sub, { color: COLOR.inkSoft }]}>{status}</Text>
        <Text style={[styles.tag, { color: COLOR.muted }]}>
          rol: {user?.role ?? "—"} · negocio {user?.businessId?.slice(0, 8) ?? "—"}
        </Text>
        <Pressable
          onPress={signOut}
          style={[styles.logout, { borderColor: COLOR.cardBorder }]}
        >
          <Text style={[styles.logoutTxt, { color: COLOR.primary }]}>
            Cerrar sesión
          </Text>
        </Pressable>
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
  title: { fontSize: 26, fontWeight: "800" },
  sub: { fontSize: 14, fontWeight: "600" },
  tag: { fontSize: 11, marginTop: 2 },
  logout: {
    marginTop: 18,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  logoutTxt: { fontSize: 14, fontWeight: "700" },
});
