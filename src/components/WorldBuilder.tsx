import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { defaultLayout, MODULE_LABELS, moveModule, toggleModule, type WorldLayout } from '../world-layout';

export default function WorldBuilder({layout, onPreview, onSave, onCancel}: {layout: WorldLayout; onPreview: (layout: WorldLayout) => void; onSave: (layout: WorldLayout) => Promise<void>; onCancel: () => void}) {
  const [draft, setDraft] = useState(layout);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const change = (next: WorldLayout) => {setDraft(next); onPreview(next); setError('');};
  const save = async () => {
    setSaving(true); setError('');
    try {await onSave(draft);} catch (e) {setError(e instanceof Error ? e.message : 'Unable to save your World.');} finally {setSaving(false);}
  };
  return <View style={s.panel}>
    <Text style={s.kicker}>WORLD BUILDER</Text>
    <Text style={s.title}>Make it yours.</Text>
    <Text style={s.copy}>Arrange what people see when they enter your World. Your posts and music are not deleted or made private by hiding a module.</Text>
    {draft.order.map((id, i) => {
      const hidden = draft.hidden.includes(id);
      return <View key={id} style={s.row}>
        <View style={s.info}><Text style={s.label}>{MODULE_LABELS[id]}</Text><Pressable disabled={saving || (!hidden && draft.hidden.length === draft.order.length - 1)} accessibilityRole="switch" accessibilityState={{checked: !hidden, disabled: saving || (!hidden && draft.hidden.length === draft.order.length - 1)}} onPress={() => change(toggleModule(draft,id))} style={s.visibility}><Text style={s.small}>{hidden ? 'Hidden · Show' : 'Visible · Hide'}</Text></Pressable></View>
        <Pressable accessibilityRole="button" accessibilityLabel={'Move '+MODULE_LABELS[id]+' up'} disabled={saving || i === 0} onPress={() => change(moveModule(draft,id,-1))} style={[s.move,i===0 && s.disabled]}><Text style={s.arrow}>↑</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={'Move '+MODULE_LABELS[id]+' down'} disabled={saving || i === draft.order.length-1} onPress={() => change(moveModule(draft,id,1))} style={[s.move,i===draft.order.length-1 && s.disabled]}><Text style={s.arrow}>↓</Text></Pressable>
      </View>;
    })}
    <Text style={s.copy}>Your live preview is directly below.</Text>
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Pressable disabled={saving} onPress={() => void save()} accessibilityRole="button" style={s.primary}>{saving ? <ActivityIndicator color="#fff"/> : <Text style={s.primaryText}>Save World</Text>}</Pressable>
    <View style={s.actions}><Pressable disabled={saving} accessibilityRole="button" onPress={() => change(defaultLayout())} style={s.move}><Text style={s.small}>Reset</Text></Pressable><Pressable disabled={saving} accessibilityRole="button" onPress={onCancel} style={s.move}><Text style={s.small}>Cancel</Text></Pressable></View>
  </View>;
}
const s = StyleSheet.create({
  panel:{backgroundColor:'#EAE5DB',padding:16,borderRadius:14,marginBottom:18,gap:10},
  kicker:{color:'#345847',fontSize:11,fontWeight:'600',letterSpacing:0.5},
  title:{color:'#25241F',fontSize:27,fontWeight:'600',letterSpacing:-0.6},
  copy:{color:'#645F55',fontSize:13,lineHeight:20},
  row:{flexDirection:'row',alignItems:'center',gap:6,backgroundColor:'#FAF8F3',paddingHorizontal:12,paddingVertical:8,borderRadius:10},
  info:{flex:1},label:{color:'#25241F',fontSize:15,fontWeight:'600'},small:{color:'#345847',fontSize:13,fontWeight:'600'},
  visibility:{minHeight:44,justifyContent:'center'},move:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center',paddingHorizontal:8},arrow:{fontSize:24,color:'#25241F'},disabled:{opacity:0.3},
  primary:{backgroundColor:'#25241F',borderRadius:10,minHeight:48,alignItems:'center',justifyContent:'center'},primaryText:{color:'#FFFFFF',fontWeight:'600',fontSize:15},
  actions:{flexDirection:'row',justifyContent:'space-between'},error:{color:'#A23E35',fontSize:13}
});
