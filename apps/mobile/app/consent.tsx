import { useEffect, useState } from 'react'
import { Alert, Linking, Pressable, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'

import { api } from '@/lib/api'
import { useFetch } from '@/lib/useFetch'
import { Loading, Screen } from '@/components/ui'
import { PremiumCard, PrimaryButton, Txt } from '@/components/kit'
import { space, typo as t, usePalette } from '@/theme'

// KVKK ONAY EKRANI (owner, 2026-12-10).
//
// Two different legal acts, kept visibly apart, because merging them is how a consent becomes invalid:
//   • AYDINLATMA — we tell her. Acknowledging it is the only required step ("Okudum, devam et").
//   • AÇIK RIZA — she agrees, or not. Each one is its own box, and NEITHER is required: the app works the
//     same with both empty. A consent that is a condition of service is not freely given (KVKK m.5/m.6).
//
// Shown when the server says `needsAnswer` — her first open, again whenever a text's version changes,
// and once more for anyone who declined health before the consequences were spelled out (2026-12-11). Also reachable from Profil (`?from=profile`) to change her answer; there it can be closed.
function Box({ checked, onPress, children }: { checked: boolean; onPress: () => void; children: React.ReactNode }) {
  const p = usePalette()
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked }} style={{ flexDirection: 'row', gap: space(3), alignItems: 'flex-start', minHeight: 44 }}>
      <View style={{ width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: checked ? p.primary : p.border, backgroundColor: checked ? p.primary : 'transparent', alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
        {checked ? <Ionicons name="checkmark" size={16} color={p.onPrimary} /> : null}
      </View>
      <View style={{ flex: 1, gap: space(1) }}>{children}</View>
    </Pressable>
  )
}

export default function Consent() {
  const p = usePalette()
  const { data, loading } = useFetch(api.consent)
  const [health, setHealth] = useState(false)
  const [campaign, setCampaign] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!data) return
    setHealth(data.defaults.health)
    setCampaign(data.defaults.campaign)
  }, [data])

  if (loading && !data) return <Loading />
  if (!data) {
    // The server could not be reached. Never trap her behind a screen we cannot complete.
    router.replace('/(tabs)')
    return null
  }

  const link = (url: string) => () => void Linking.openURL(url)
  const save = async () => {
    setBusy(true)
    try {
      const r = await api.setConsent({ health, campaign })
      if (!r.ok) throw new Error(r.error.code)
      if (router.canGoBack()) router.back()
      else router.replace('/(tabs)')
    } catch {
      Alert.alert('Kaydedilemedi', 'Bağlantını kontrol edip tekrar dener misin?')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen>
      <View style={{ gap: space(4), paddingVertical: space(4) }}>
        <View style={{ gap: space(1.5) }}>
          <Txt role="h2">Kişisel verilerin</Txt>
          <Txt role="body" tone="secondary">Uygulamayı kullanmadan önce verilerini nasıl işlediğimizi okumanı istiyoruz. Aşağıdaki izinler uygulamayı kullanmak için zorunlu değil; vermezsen yalnızca altında yazan hizmetler verilemez.</Txt>
        </View>

        <PremiumCard>
          <View style={{ gap: space(2) }}>
            <Txt role="h3">Aydınlatma metni</Txt>
            <Txt role="caption" tone="muted">Hangi verini, hangi amaçla, kimlerle paylaşarak işlediğimizi ve haklarını anlatır.</Txt>
            <Pressable onPress={link(data.required.notice.url)} hitSlop={8}>
              <Text style={[t.caption, { color: p.primary }]}>Aydınlatma metnini oku</Text>
            </Pressable>
          </View>
        </PremiumCard>

        <PremiumCard>
          <View style={{ gap: space(3) }}>
            <Txt role="h3">İzinlerin (isteğe bağlı)</Txt>
            <Box checked={health} onPress={() => setHealth((v) => !v)}>
              <Txt role="caption" tone="secondary">Sağlık bilgilerimin (vücut ölçümleri, beyan ettiğim rahatsızlıklar) antrenmanımın güvenli ve bana uygun yürütülmesi için işlenmesine açık rıza veriyorum.</Txt>
              <Txt role="caption" tone="muted">Vermezsen: vücut ölçümün alınamaz, gelişim fotoğrafın çekilemez, kalori takibi kullanılamaz, sana özel antrenman programı hazırlanamaz.</Txt>
              <Pressable onPress={link(data.required.health.url)} hitSlop={8}>
                <Text style={[t.caption, { color: p.primary }]}>Açık rıza metnini oku</Text>
              </Pressable>
            </Box>
            <Box checked={campaign} onPress={() => setCampaign((v) => !v)}>
              <Txt role="caption" tone="secondary">Kampanya ve duyurulardan haberdar olmak için bana ileti gönderilmesine izin veriyorum.</Txt>
              <Txt role="caption" tone="muted">Vermezsen: kampanya ve indirim duyurularını sana gönderemeyiz.</Txt>
            </Box>
            <Txt role="caption" tone="muted">İzinlerini istediğin zaman Profil &gt; Kişisel verilerim bölümünden değiştirebilirsin.</Txt>
          </View>
        </PremiumCard>

        <PrimaryButton label="Aydınlatma metnini okudum, devam et" onPress={() => void save()} loading={busy} full />
      </View>
    </Screen>
  )
}
