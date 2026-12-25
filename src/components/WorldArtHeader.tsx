import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

// A bundled art-direction study from the founder's prior visual exploration.
// This is not a derived image of the signed-in member's music or a published World.
const ART = require('../../assets/convergence/reference-world.jpg');
export default function WorldArtHeader({onRestore}:{onRestore:()=>void}) {
  return <View style={s.root}>
    <Image source={ART} resizeMode="cover" style={s.art}
      accessibilityLabel="Reference composition: painted blue portrait, radiant color, overlapping landscape and translucent green shapes"/>
    <View style={s.top}>
      <Text style={s.label}>WORLD / ART DIRECTION</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Restore your original profile header" onPress={onRestore} style={s.restore}>
        <Text style={s.restoreText}>Original header</Text>
      </Pressable>
    </View>
    <View style={s.bottom}>
      <Text style={s.eyebrow}>OVRLEE</Text>
      <Text style={s.title}>A world in music.</Text>
      <Text style={s.disclosure}>Reference artwork · not your listening data</Text>
    </View>
  </View>;
}
const s=StyleSheet.create({
 root:{width:'100%',aspectRatio:0.84,overflow:'hidden',backgroundColor:'#15191F'},
 art:{position:'absolute',top:0,left:0,right:0,bottom:0,width:'100%',height:'100%'},
 top:{position:'absolute',top:0,left:0,right:0,padding:16,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
 label:{color:'#FFF',fontSize:10,fontWeight:'700',letterSpacing:1.2,backgroundColor:'#121518DD',paddingHorizontal:10,paddingVertical:8},
 restore:{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderRadius:4,backgroundColor:'#121518E6'},
 restoreText:{color:'#FFF',fontSize:12,fontWeight:'600'},
 bottom:{position:'absolute',bottom:50,left:0,right:0,paddingHorizontal:20,paddingVertical:14,backgroundColor:'#101418D9',gap:4},
 eyebrow:{color:'#E3E5E6',fontSize:10,fontWeight:'700',letterSpacing:2},
 title:{color:'#FFF',fontSize:33,fontWeight:'600',letterSpacing:-1.5},
 disclosure:{color:'#F4F4F4',fontSize:11,lineHeight:15}
});
