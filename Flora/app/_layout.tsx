import { FloraPageHeader } from "@/components/flora-page-header";
import { MonitoringProvider } from "@/contexts/monitoring-context";
import { AgroProvider } from "@/contexts/agro-context";
import { router, Stack } from "expo-router";
import { LanguageProvider } from "@/contexts/language-context";
import { AgentDataProvider } from "@/contexts/agent-data-context";
import { ChatHistoryProvider } from "@/contexts/chat-history-context";
import { ThemeProvider } from "@/contexts/theme-context";

export default function RootLayout() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AgroProvider>
        <AgentDataProvider>
          <ChatHistoryProvider>
          <MonitoringProvider>
            <Stack screenOptions={{
              header: ({ options, route }) => <FloraPageHeader title={options.title ?? "Flora AI"}
                onBack={route.name === "welcome" ? undefined : () => router.canGoBack() ? router.back() : router.replace("/home")} />,
            }}>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="welcome" options={{ title: "Welcome", animation: "fade" }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="login" options={{ title: "Sign in" }} />
              <Stack.Screen name="signup" options={{ title: "Create account" }} />
              <Stack.Screen name="reset-password" options={{ title: "Account recovery" }} />
              <Stack.Screen name="checkout" options={{ title: "Checkout" }} />
              <Stack.Screen name="history" options={{ title: "Scan history" }} />
              <Stack.Screen name="chat-history" options={{ title: "Chat history" }} />
              <Stack.Screen name="my-vets" options={{ title: "My Vets" }} />
              <Stack.Screen name="my-shop" options={{ title: "My Shop" }} />
              <Stack.Screen name="farmer-shop" options={{ title: "Farmer's shop" }} />
              <Stack.Screen name="settings" options={{ title: "Settings" }} />
              <Stack.Screen name="plugins" options={{ title: "Plugins" }} />
              <Stack.Screen name="farms" options={{ title: "Your farms" }} />
              <Stack.Screen name="farm-overview" options={{ title: "Farm overview" }} />
              <Stack.Screen name="farm-form" options={{ title: "Farm details" }} />
              <Stack.Screen name="farm-forecast" options={{ title: "Forecast and crop planner" }} />
              <Stack.Screen name="device-setup" options={{ title: "Device setup" }} />
              <Stack.Screen name="farm-device" options={{ title: "Device monitor" }} />
              <Stack.Screen name="monitor-new" options={{ title: "Create monitoring profile" }} />
              <Stack.Screen name="monitor-profile" options={{ title: "Care profile" }} />
              <Stack.Screen name="feedback" options={{ title: "Feedback" }} />
              <Stack.Screen name="animal-well-being" options={{ title: "Animal well-being" }} />
              <Stack.Screen name="farm-profile" options={{ title: "Farm profile" }} />
              <Stack.Screen name="field-zones" options={{ title: "Field zones" }} />
              <Stack.Screen name="crop-monitoring-schedule" options={{ title: "Crop monitoring schedule" }} />
              <Stack.Screen name="disease-alert-preferences" options={{ title: "Disease alert preferences" }} />
              <Stack.Screen name="weather-units" options={{ title: "Weather units" }} />
              <Stack.Screen name="data-sync" options={{ title: "Data sync" }} />
              <Stack.Screen name="privacy-and-data" options={{ title: "Privacy and Data" }} />
              <Stack.Screen name="farmer-help-support" options={{ title: "Help" }} />
              <Stack.Screen name="alert-details" options={{ title: "Alert details" }} />
              <Stack.Screen name="language-settings" options={{ title: "Language settings" }} />
              <Stack.Screen name="upload-snapshot" options={{ title: "Photo check" }} />
              <Stack.Screen name="scanning" options={{ title: "Scanning" }} />
              <Stack.Screen name="live-monitoring" options={{ headerShown: false }} />
              <Stack.Screen name="monitoring-notes" options={{ title: "Monitoring notes" }} />
              <Stack.Screen name="chat-conversation" options={{ title: "Flora AI" }} />
            </Stack>
          </MonitoringProvider>
          </ChatHistoryProvider>
        </AgentDataProvider>
        </AgroProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
