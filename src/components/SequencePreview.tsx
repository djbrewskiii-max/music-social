import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

export type SequenceTrack = { id?: string; song: string; artist: string; artworkUrl?: string };
type Props = { tracks: readonly SequenceTrack[]; caption: string; coverUri?: string; onMove?: (from: number, to: number) => void; onOpenTrack?: (track: SequenceTrack) => void; author?: string };

// A preview of the existing ordered music_items payload. No derived artwork,
// lyrics, audio, or new post format is generated here.
export default function SequencePreview({ tracks, caption, coverUri, onMove, onOpenTrack, author }: Props) {
  const scroll = useRef<ScrollView>(null);
  const [width,setWidth] = useState(0);
  const [page,setPage] = useState(0);
  const last = tracks.length;
  const active = Math.min(page,last);
  const track = active > 0 ? tracks[active-1] : null;
  useEffect(()=>{
    if (page > last) setPage(last);
    if(width>0) scroll.current?.scrollTo({x:Math.min(page,last)*width,animated:false});
  },[last,width]); // Reposition after attachment removal or resize.
  const go=(p:number)=>{
    const next=Math.min(last,Math.max(0,p));
    setPage(next);
    if(width>0) scroll.current?.scrollTo({x:next*width,animated:true});
  };
  const settled=(e:NativeSyntheticEvent<NativeScrollEvent>)=>{
    if(width>0) setPage(Math.min(last,Math.max(0,Math.round(e.nativeEvent.contentOffset.x/width))));
  };
  const move=(direction:number)=>{
    const from=active-1, to=from+direction;
    if(from<0||to<0||to>=last) return;
    if (!onMove) return;
    onMove(from,to);
    go(to+1);
  };
  const title=caption.trim() || (onMove ? 'My rotation' : 'Musical selection');
  return <View style={s.root}>
    <View style={s.header}><View style={{flex:1}}><Text style={s.kicker}>{onMove?'OVRLEE / STUDIO':'OVRLEE / SEQUENCE'}</Text><Text style={s.heading}>{onMove?'Sequence preview':'Explore this selection'}</Text></View><Text style={s.counter}>{active+1} / {last+1}</Text></View>
    <Text style={s.hint}>{onMove?'Swipe through your selection. Each song gets its own page.':'Swipe to discover each song in the selection.'}</Text>
    <View onLayout={e=>setWidth(e.nativeEvent.layout.width)} style={s.viewport}>
      {width>0 && <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={settled} decelerationRate="fast" accessibilityLabel="Sequence pages">
        <View style={[s.page,{width}]}>
          {coverUri ? <Image source={{uri:coverUri}} style={s.coverPhoto} resizeMode="contain" accessibilityLabel="Your selected cover photo"/> : <View style={s.openingArt}><Text style={s.openingNumber}>{String(last).padStart(2,'0')}</Text><Text style={s.openingLabel}>TRACKS / {onMove?'SELECTED BY YOU':'CURATED SELECTION'}</Text></View>}
          <Text style={s.coverLabel}>A MUSICAL SELECTION</Text><Text style={s.coverTitle} numberOfLines={4}>{title}</Text>{!!author&&<Text style={s.artist}>{author}</Text>}<Text style={s.credit}>ovrlee.</Text>
        </View>
        {tracks.map((t,i)=><View key={(t.id||t.song)+':'+i} style={[s.page,{width}]}>
          <View style={s.slideTop}><Text style={s.coverLabel}>TRACK {String(i+1).padStart(2,'0')}</Text><Text style={s.coverLabel}>OF {String(last).padStart(2,'0')}</Text></View>
          {t.artworkUrl ? <Image source={{uri:t.artworkUrl}} style={s.art} resizeMode="contain" accessibilityLabel={'Artwork for '+t.song}/> : <View style={[s.art,s.emptyArt]}><Text style={s.emptyText}>♪</Text></View>}
          <Text style={s.trackTitle} numberOfLines={3}>{t.song}</Text><Text style={s.artist} numberOfLines={2}>{t.artist}</Text><Text style={s.credit}>ovrlee.</Text>
        </View>)}
      </ScrollView>}
    </View>
    <View style={s.navigation}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous page" disabled={active===0} onPress={()=>go(active-1)} style={[s.button,active===0&&s.disabled]}><Text style={s.buttonText}>‹ Previous</Text></Pressable>
      <Text style={s.counter}>{active===0?'Cover':'Track '+active}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Next page" disabled={active===last} onPress={()=>go(active+1)} style={[s.button,active===last&&s.disabled]}><Text style={s.buttonText}>Next ›</Text></Pressable>
    </View>
    {track && onMove && <View style={s.reorder}>
      <Text style={s.hint}>Change the order of this track</Text>
      <View style={s.navigation}>
        <Pressable accessibilityRole="button" disabled={active===1} onPress={()=>move(-1)} style={[s.button,active===1&&s.disabled]}><Text style={s.buttonText}>Move earlier</Text></Pressable>
        <Pressable accessibilityRole="button" disabled={active===last} onPress={()=>move(1)} style={[s.button,active===last&&s.disabled]}><Text style={s.buttonText}>Move later</Text></Pressable>
      </View>
    </View>}
    {track && onOpenTrack && <Pressable accessibilityRole="button" accessibilityLabel={'Open '+track.song+' in your music service'} onPress={()=>onOpenTrack(track)} style={s.open}><Text style={s.openText}>Open in music app ↗</Text></Pressable>}
    <Text style={s.hint}>{onMove?'Founder preview. Existing posts preserve this track order. No audio or lyrics are included.':'Founder preview of an existing music post. Opens tracks in your music service; no embedded audio.'}</Text>
  </View>;
}
const s=StyleSheet.create({
 root:{marginTop:24,marginBottom:12,backgroundColor:'#F4F1EB',padding:16,borderRadius:12,gap:12},
 header:{flexDirection:'row',alignItems:'center',gap:8},kicker:{fontSize:10,letterSpacing:1.2,fontWeight:'700',color:'#655F55'},heading:{fontSize:23,fontWeight:'700',color:'#25241F',letterSpacing:-.7,marginTop:4},counter:{fontSize:12,color:'#655F55',fontWeight:'600'},hint:{fontSize:12,lineHeight:18,color:'#655F55'},
 viewport:{width:'100%',minHeight:300,backgroundColor:'#E6E1D8',overflow:'hidden',borderRadius:5},page:{padding:16,gap:10,justifyContent:'center'},
 coverPhoto:{width:'100%',aspectRatio:1.2,backgroundColor:'#D5CFC5'},openingArt:{width:'100%',aspectRatio:1.25,backgroundColor:'#292823',justifyContent:'flex-end',padding:18},openingNumber:{fontSize:70,fontWeight:'700',letterSpacing:-5,color:'#F4F1EB'},openingLabel:{fontSize:10,fontWeight:'600',letterSpacing:1,color:'#F4F1EB'},
 coverLabel:{fontSize:10,letterSpacing:1.1,fontWeight:'700',color:'#655F55'},coverTitle:{fontSize:32,lineHeight:36,fontWeight:'700',letterSpacing:-1,color:'#25241F'},credit:{fontSize:14,fontWeight:'700',color:'#25241F',marginTop:12},slideTop:{flexDirection:'row',justifyContent:'space-between'},
 art:{width:'100%',aspectRatio:1,backgroundColor:'#D5CFC5'},emptyArt:{alignItems:'center',justifyContent:'center'},emptyText:{fontSize:45,color:'#625F59'},trackTitle:{fontSize:26,fontWeight:'700',color:'#25241F',letterSpacing:-.6},artist:{fontSize:15,color:'#655F55'},
 navigation:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:6},button:{minHeight:44,justifyContent:'center',paddingHorizontal:8,borderWidth:1,borderColor:'#B7B0A4',borderRadius:5},buttonText:{fontSize:12,fontWeight:'600',color:'#25241F'},disabled:{opacity:.35},reorder:{gap:6},open:{minHeight:44,backgroundColor:'#25241F',borderRadius:5,alignItems:'center',justifyContent:'center',padding:8},openText:{color:'#FFF',fontWeight:'600',fontSize:14}
});
