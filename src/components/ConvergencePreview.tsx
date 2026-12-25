import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { planConvergence, type BlendAsset } from '../convergence-plan';

export const CONVERGENCE_PREVIEW = process.env.EXPO_PUBLIC_CONVERGENCE_PREVIEW === '1';
type Source = { id: string; title: string; artist: string; image: ImageSourcePropType; plays: number };
type Demo = { id: string; name: string; background: string; sources: Source[] };
// Original procedural test artwork, not catalog assets. Titles and listening counts are fictional.
const demos: Demo[] = [
  { id: 'afterimage', name: 'Afterimage', background: '#29252f', sources: [{ id: 'afterimage-1', title: 'Soft focus', artist: 'Glass Hours', image: require('../../assets/convergence/afterimage-1.png'), plays: 38 }, { id: 'afterimage-2', title: 'Red thread', artist: 'Static Form', image: require('../../assets/convergence/afterimage-2.png'), plays: 23 }, { id: 'afterimage-3', title: 'Signal loss', artist: 'Night Index', image: require('../../assets/convergence/afterimage-3.png'), plays: 16 }] },
  { id: 'daybreak', name: 'Daybreak', background: '#3c392d', sources: [{ id: 'daybreak-1', title: 'Sunroom', artist: 'Field Notes', image: require('../../assets/convergence/daybreak-1.png'), plays: 38 }, { id: 'daybreak-2', title: 'Waterline', artist: 'Morrow', image: require('../../assets/convergence/daybreak-2.png'), plays: 23 }, { id: 'daybreak-3', title: 'Blue distance', artist: 'Open Atlas', image: require('../../assets/convergence/daybreak-3.png'), plays: 16 }] },
  { id: 'kinetic', name: 'Kinetic', background: '#24252d', sources: [{ id: 'kinetic-1', title: 'Pulse', artist: 'Vector House', image: require('../../assets/convergence/kinetic-1.png'), plays: 38 }, { id: 'kinetic-2', title: 'Mirror body', artist: 'Chrome Relay', image: require('../../assets/convergence/kinetic-2.png'), plays: 23 }, { id: 'kinetic-3', title: 'Collision', artist: 'Loose Circuit', image: require('../../assets/convergence/kinetic-3.png'), plays: 16 }] }
];
const snapshotTime = 1800000000000;

export default function ConvergencePreview() {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const demo = demos[index];
  const plan = useMemo(() => {
    const inputs: BlendAsset[] = demo.sources.map((s,i) => ({
      id:s.id, source:'first-party', permission:'blend-approved', provenanceRef:'ovrlee-demo:'+s.id,
      plays:s.plays, lastPlayedAt:snapshotTime-i*86400000,
    }));
    return planConvergence(inputs,snapshotTime);
  },[demo]);
  const focus = demo.sources.find(s=>s.id===selected);
  return <View style={styles.root}>
    <View style={styles.top}>
      <Text style={styles.kicker}>OVRLEE / CONVERGENCE</Text>
      <Text style={styles.label}>Design lab · fictional listening</Text>
    </View>
    <View style={[styles.canvas,{backgroundColor:demo.background}]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {demo.sources.map((s,i)=>{
          const layer=plan.layers.find(l=>l.assetId===s.id);
          const opacity=selected ? (selected===s.id?1:i===0?.36:.19) : i===0?1:Math.min(1,.62+(layer?.weight??0)*.9);
          return <Image key={s.id} source={s.image} resizeMode="cover" style={[styles.image,{opacity}]} />;
        })}
      </View>
      <View style={styles.canvasTop}><Text style={styles.canvasIndex}>0{index+1} / 0{demos.length}</Text></View>
      <View style={styles.canvasBottom}>
        <Text style={styles.eyebrow}>{focus?'SELECTED INFLUENCE':'A WORLD IN MOTION'}</Text>
        <Text style={styles.heroTitle}>{focus?.title ?? demo.name}</Text>
        <Text style={styles.heroCopy}>{focus?focus.artist:'Three visual sources, one composition.'}</Text>
      </View>
    </View>
    <View style={styles.controls} accessibilityLabel="Choose a demonstration World">
      {demos.map((d,i)=><Pressable key={d.id} accessibilityRole="button" accessibilityState={{selected:index===i}} onPress={()=>{setIndex(i);setSelected(null)}} style={[styles.choice,index===i&&styles.chosen]}><Text style={[styles.choiceText,index===i&&styles.chosenText]}>{d.name}</Text></Pressable>)}
    </View>
    <View style={styles.sectionHead}><Text style={styles.heading}>Inside this World</Text><Pressable accessibilityRole="button" disabled={!selected} onPress={()=>setSelected(null)} style={styles.reset}><Text style={[styles.resetText,!selected&&{opacity:.45}]}>Reset</Text></Pressable></View>
    {demo.sources.map(s=><Pressable key={s.id} accessibilityRole="button" accessibilityLabel={s.title+' by '+s.artist} accessibilityState={{selected:selected===s.id}} onPress={()=>setSelected(selected===s.id?null:s.id)} style={styles.source}>
      <View style={[styles.thumb,{backgroundColor:demo.background}]}><Image source={s.image} style={styles.image} resizeMode="cover" /></View>
      <View style={{flex:1}}><Text style={styles.track}>{s.title}</Text><Text style={styles.artist}>{s.artist} · {s.plays} demo plays</Text></View>
      <Text style={styles.mark}>{selected===s.id?'●':'↗'}</Text>
    </Pressable>)}
    <Text style={styles.footer}>Original test layers. No personal listening data or provider artwork is used.</Text>
  </View>
}
const styles=StyleSheet.create({
 root:{marginHorizontal:-22,marginBottom:24,backgroundColor:'#F4F1EB'},
 top:{paddingHorizontal:22,paddingTop:8,paddingBottom:12,gap:4},kicker:{fontSize:11,fontWeight:'700',letterSpacing:1.4,color:'#282624'},label:{fontSize:12,color:'#625F59'},
 canvas:{aspectRatio:0.76,width:'100%',overflow:'hidden',justifyContent:'space-between'},image:{position:'absolute',width:'100%',height:'100%',top:0,left:0},
 canvasTop:{alignItems:'flex-end',padding:18},canvasIndex:{color:'#FFF',fontSize:12,fontWeight:'600',backgroundColor:'#171719CC',paddingHorizontal:10,paddingVertical:6,borderRadius:4},
 canvasBottom:{backgroundColor:'#151518E6',padding:22,gap:5},eyebrow:{color:'#DCD8D0',fontSize:10,letterSpacing:1.5,fontWeight:'600'},heroTitle:{color:'#FFF',fontSize:42,fontWeight:'700',letterSpacing:-2},heroCopy:{color:'#F2EDE6',fontSize:14},
 controls:{paddingHorizontal:22,flexDirection:'row',gap:6,marginTop:12},choice:{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#CAC4B9',borderRadius:6,paddingHorizontal:4},chosen:{backgroundColor:'#25241F',borderColor:'#25241F'},choiceText:{fontSize:13,color:'#25241F',fontWeight:'600'},chosenText:{color:'#FFF'},
 sectionHead:{paddingHorizontal:22,flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:12},heading:{fontSize:20,fontWeight:'600',color:'#25241F'},reset:{minHeight:44,justifyContent:'center',paddingHorizontal:6},resetText:{color:'#345847',fontWeight:'600',fontSize:13},
 source:{marginHorizontal:22,borderBottomWidth:StyleSheet.hairlineWidth,borderBottomColor:'#CFC8BC',flexDirection:'row',alignItems:'center',minHeight:62,gap:12},thumb:{width:42,height:42,overflow:'hidden'},track:{fontSize:15,fontWeight:'600',color:'#25241F'},artist:{fontSize:12,color:'#625F59',marginTop:3},mark:{fontSize:17,color:'#345847'},footer:{marginHorizontal:22,marginTop:12,fontSize:12,color:'#625F59',lineHeight:18}
});
