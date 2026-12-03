import { useChatHistory } from '@/contexts/chat-history-context';
import { useLanguage } from '@/contexts/language-context';
import { useTheme } from '@/contexts/theme-context';
import { ScanProfilePrompt } from '@/components/agro/monitoring';
import { Icon, Text } from '@/components/agro/ui';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buildCareReply, careGuidance } from '@/services/care-guidance';
import { type ScrollViewInstance, ActivityIndicator, AppState, Image, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { appendDictation, speechLanguages, useChatVoice } from '@/hooks/use-chat-voice';

function MessageImage({ uri, caption }: { uri: string; caption: string }) {
  const [failed, setFailed] = useState(false);
  const { colors } = useTheme();
  return <View style={{ gap: 6 }}>{failed ? <Text style={{ color: colors.muted }}>Photo unavailable. Please attach it again.</Text> : <Image source={{ uri }} accessibilityLabel={caption} onError={() => setFailed(true)} resizeMode="contain" style={{ width: '100%', height: 220, borderRadius: 14, backgroundColor: colors.raised }} />}<Text style={{ fontSize: 11, color: colors.muted }}>{caption}</Text></View>;
}
export default function ChatConversationScreen() {
  const { colors } = useTheme();
  const { language, tr } = useLanguage();
  const { status, speaking, voiceNotice, setVoiceNotice, startDictation, finishDictation, readReply, stopSpeaking, stopVoice } = useChatVoice();
  const { getSession, startConversation, sendMessage, retryMessage } = useChatHistory();
  const { sessionId, voice } = useLocalSearchParams<{ sessionId?: string; voice?: string }>();
  const session = sessionId ? getSession(sessionId) : undefined;
  const voiceAgent = !sessionId && (voice === 'crop' || voice === 'animal') ? voice : undefined;
  const agent = session?.agent ?? voiceAgent ?? 'crop';
  const guidance = careGuidance[agent];
  const [input, setInput] = useState('');
  const [notice, setNotice] = useState('');
  const [spokenReplies, setSpokenReplies] = useState<boolean | undefined>(voiceAgent ? true : undefined);
  const scroll = useRef<ScrollViewInstance>(null);
  const nearBottom = useRef(true);
  const startingSession = useRef(false);
  const voiceReply = useRef<{ sessionId: string; index: number } | undefined>(undefined);
  const thinking = session?.messages.some(m => m.status === 'thinking') ?? false;
  const stopConversationVoice = useCallback(() => {
    voiceReply.current = undefined;
    stopVoice();
  }, [stopVoice]);

  useFocusEffect(useCallback(() => stopConversationVoice, [stopConversationVoice]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') stopConversationVoice();
    });
    return () => subscription.remove();
  }, [stopConversationVoice]);
  useEffect(() => {
    const pending = voiceReply.current;
    if (!pending || session?.id !== pending.sessionId) return;
    const reply = session.messages[pending.index];
    if (!reply || reply.status === 'thinking') return;
    voiceReply.current = undefined;
    if (spokenReplies && reply.role === 'assistant' && reply.status === 'complete') void readReply(reply.id, reply.text);
  }, [readReply, session, spokenReplies]);

  const changeSpokenReplies = (enabled: boolean) => {
    setSpokenReplies(enabled);
    if (!enabled) {
      void stopSpeaking();
      return;
    }
    const pendingIndex = session?.messages.findIndex(message => message.status === 'thinking') ?? -1;
    if (session && pendingIndex >= 0) voiceReply.current = { sessionId: session.id, index: pendingIndex };
  };

  const ask = () => {
    const question = input.trim();
    if (!question || (!session && !voiceAgent) || thinking || status !== 'idle') return;
    if (!session) {
      if (!voiceAgent || startingSession.current) return;
      startingSession.current = true;
      const id = startConversation(voiceAgent, question, async () => ({ text: buildCareReply(voiceAgent) }));
      voiceReply.current = { sessionId: id, index: 1 };
      router.setParams({ sessionId: id, voice: undefined });
    } else {
      voiceReply.current = { sessionId: session.id, index: session.messages.length + 1 };
      sendMessage(session.id, question);
    }
    setVoiceNotice('');
    nearBottom.current = true;
    setInput('');
  };
  const toggleMicrophone = () => {
    if (status === 'listening') finishDictation();
    else if (status !== 'idle') stopVoice();
    else {
      Keyboard.dismiss();
      void startDictation(speechLanguages[language], text => {
        setSpokenReplies(current => current ?? true);
        setInput(current => appendDictation(current, text));
      });
    }
  };
  const voiceStatus = status === 'listening' ? 'Listening… Tap the microphone to finish.'
    : status === 'starting' ? 'Starting voice input…' : status === 'finishing' ? 'Transcribing…' : voiceNotice;
  const canSend = !!(session || voiceAgent) && !thinking && !!input.trim() && status === 'idle';
  return <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: colors.bg }}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <View style={[styles.header, { borderBottomColor: colors.line }]}>
      <View style={{ flex: 1 }}><Text style={{ fontSize: 11, color: colors.muted }}>{agent === 'animal' ? 'Animal care' : 'Plant care'} · Preview assistant</Text></View>
      {!!(session || voiceAgent) && <View style={styles.spokenControls}>
        <Icon name={spokenReplies ? 'volume-high-outline' : 'volume-off-outline'} size={18} />
        <Text style={styles.spokenLabel}>{tr('Spoken replies')}</Text>
        <Switch accessibilityLabel={tr('Spoken replies')} value={spokenReplies ?? false} onValueChange={changeSpokenReplies}
          trackColor={{ false: colors.line, true: colors.mint }} />
      </View>}
    </View>
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.messages} onScroll={event => { const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent; nearBottom.current = contentOffset.y + layoutMeasurement.height >= contentSize.height - 100; }} scrollEventThrottle={100} onContentSizeChange={() => { if (nearBottom.current) scroll.current?.scrollToEnd({ animated: true }); }}>
      {session?.messages.map((msg, index) => <View key={msg.id} style={[styles.message, { alignSelf: msg.role === 'user' ? 'flex-end' : 'stretch', backgroundColor: msg.role === 'user' ? colors.raised : colors.card, borderColor: colors.line, maxWidth: msg.role === 'user' ? '88%' : '100%' }]}>
        <Text style={{ color: colors.mint, fontWeight: '700', fontSize: 12 }}>{msg.role === 'user' ? 'You' : 'Flora AI'}</Text>
        {msg.status === 'thinking' ? <View accessibilityRole="progressbar" accessibilityLabel="AI is thinking" accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 }}><ActivityIndicator color={colors.mint} /><View><Text>AI is thinking…</Text><Text style={{ color: colors.muted, fontSize: 11 }}>Preparing your response</Text></View></View> : <>
          {!!msg.text && <Text selectable style={{ fontSize: 14, lineHeight: 23 }}>{msg.text}</Text>}
          {(msg.scan?.imageUri || msg.imageUri) && <MessageImage uri={(msg.scan?.imageUri || msg.imageUri)!} caption={msg.role === 'user' ? 'Your attached photo' : 'Photo from this check — not a diagnostic reference image'} />}
          {msg.status === 'error' && <Pressable accessibilityRole="button" disabled={thinking} onPress={() => {
            voiceReply.current = { sessionId: session.id, index };
            retryMessage(session.id, msg.id);
          }} style={styles.action}><Icon name="refresh" size={17} /><Text style={{ color: colors.mint }}>Try again</Text></Pressable>}
          {msg.role === 'assistant' && msg.status !== 'error' && <>
            {!!msg.text && <Pressable accessibilityRole="button" disabled={status !== 'idle'} onPress={() => void readReply(msg.id, msg.text)} style={styles.action}>
              <Icon name={speaking === msg.id ? 'stop-circle-outline' : 'volume-high-outline'} size={17} />
              <Text style={{ color: colors.mint }}>{speaking === msg.id ? 'Stop reading' : 'Read aloud'}</Text>
            </Pressable>}
            {msg.scan && <ScanProfilePrompt scan={msg.scan} />}
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/nearby-care', params: { category: guidance.search } })} style={styles.action}><Icon name="location-outline" size={17} /><Text style={{ color: colors.mint }}>Find nearby care</Text></Pressable>
            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(guidance.url).catch(() => setNotice('Could not open the guidance source.'))}><Text style={{ fontSize: 12, color: colors.mint, textDecorationLine: 'underline' }}>{guidance.source} ↗</Text></Pressable>
          </>}
        </>}
      </View>)}
      {voiceAgent && <Text>Tap the microphone to speak, then review and send your message.</Text>}
      {!session && !voiceAgent && <Text>Chat not found. Start a conversation from the Scan tab.</Text>}
      {!!notice && <Text accessibilityRole="alert">{notice}</Text>}
    </ScrollView>
    {!!voiceStatus && <Text accessibilityLiveRegion="polite" style={[styles.voiceStatus, { color: colors.muted }]}>{voiceStatus}</Text>}
    <View style={[styles.composer, { backgroundColor: colors.card, borderColor: colors.line }]}>
      <TextInput accessibilityLabel="Message Flora AI" multiline maxLength={3000} value={input} onChangeText={setInput}
        placeholder="Ask a follow-up…" placeholderTextColor={colors.muted} style={{ flex: 1, color: colors.text, minHeight: 42, maxHeight: 120, padding: 10 }} />
      <Pressable accessibilityRole="button" accessibilityLabel={status === 'idle' ? 'Voice message' : status === 'listening' ? 'Finish voice message' : 'Cancel voice input'}
        disabled={(!session && !voiceAgent) || (thinking && status === 'idle')} onPress={toggleMicrophone}
        style={[styles.send, { backgroundColor: status === 'idle' ? colors.raised : colors.mint }]}>
        <Icon name={status === 'idle' ? 'mic-outline' : 'stop-circle-outline'} color={status === 'idle' ? colors.mint : colors.bg} size={22} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={!canSend} onPress={ask}
        style={[styles.send, { backgroundColor: colors.mint, opacity: canSend ? 1 : 0.4 }]}>
        <Icon name="arrow-up" color="#FFFFFF" size={21} />
      </Pressable>
    </View>
  </KeyboardAvoidingView></SafeAreaView>;
}
const styles = StyleSheet.create({ header: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 8, borderBottomWidth: 1 }, spokenControls: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, gap: 6 }, spokenLabel: { flexShrink: 1, fontSize: 13, fontWeight: '600' }, messages: { padding: 16, gap: 16, maxWidth: 760, width: '100%', alignSelf: 'center', paddingBottom: 24 }, message: { padding: 16, borderRadius: 20, borderWidth: 1, gap: 12 }, action: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44 }, voiceStatus: { fontSize: 13, paddingHorizontal: 16, textAlign: 'center' }, composer: { margin: 12, padding: 8, gap: 6, borderWidth: 1, borderRadius: 24, flexDirection: 'row', alignItems: 'flex-end', maxWidth: 736, width: '94%', alignSelf: 'center' }, send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' } });
