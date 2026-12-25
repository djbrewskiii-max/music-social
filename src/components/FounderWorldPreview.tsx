import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import ConvergencePreview from './ConvergencePreview';
import { useAppearance } from '../appearance';

// The existing profile and its data remain unchanged. The private preview
// channel exposes a clearly labeled, locally rendered experiment.
export default function FounderWorldPreview() {
  const { colors } = useAppearance();
  const [open,setOpen] = useState(false);
  return <View style={s.root}>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:open}}
      accessibilityLabel={open?'Close new World preview':'Explore the new World preview'}
      onPress={()=>setOpen(v=>!v)}
      style={[s.entry,{backgroundColor:colors.surface,borderColor:colors.border}]}>
      <View style={{flex:1,gap:4}}>
        <Text style={[s.eyebrow,{color:colors.secondary}]}>OVRLEE · DESIGN LAB</Text>
        <Text style={[s.title,{color:colors.text}]}>{open?'Close new World preview':'Explore the new World'}</Text>
        <Text style={[s.caption,{color:colors.secondary}]}>Three experimental compositions · fictional listening</Text>
      </View>
      <Text style={[s.arrow,{color:colors.text}]}>{open?'−':'↗'}</Text>
    </Pressable>
    {open && <ConvergencePreview/>}
  </View>;
}
const s=StyleSheet.create({root:{marginBottom:18},entry:{minHeight:78,padding:16,borderWidth:1,borderRadius:12,flexDirection:'row',alignItems:'center',gap:12},eyebrow:{fontSize:10,fontWeight:'700',letterSpacing:1},title:{fontSize:19,fontWeight:'700'},caption:{fontSize:12,lineHeight:17},arrow:{fontSize:24,fontWeight:'500'}});
