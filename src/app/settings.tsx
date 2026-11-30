import { SymbolView } from 'expo-symbols';
import { router, useFocusEffect } from 'expo-router';
import { Alert, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import {useCallback,useEffect,useState} from 'react';
import {isOverlyIntroEnabled,setOverlyIntroEnabled} from '../overly-preferences';
import { useAppearance, type AppearancePreference } from '../appearance';
import { unregisterPushNotifications } from '../notifications';
import { supabase } from '../supabase';
import {getMusicProvider} from '../music-provider';

type RowProps={
  icon:string;label:string;detail?:string;onPress:()=>void;first?:boolean;
};
export default function SettingsScreen(){
  const {colors,preference,setPreference}=useAppearance();
  const [introEnabled,setIntroEnabled]=useState(true);
  const [service,setService]=useState<'spotify'|'apple_music'>('apple_music');
  useFocusEffect(useCallback(()=>{let active=true;void getMusicProvider().then(value=>{if(active)setService(value);});return()=>{active=false;};},[]));
  useEffect(()=>{let active=true;isOverlyIntroEnabled().then(next=>{if(active)setIntroEnabled(next);}).catch(()=>{});return()=>{active=false;};},[]);
  const toggleIntro=async()=>{const next=!introEnabled;try{await setOverlyIntroEnabled(next);setIntroEnabled(next);}catch{Alert.alert('Could not update preference','Please try again.');}};
  const row=({icon,label,detail,onPress,first}:RowProps)=>(
    <Pressable key={label} accessibilityRole="button" onPress={onPress}
      style={({pressed})=>[styles.row,!first&&{borderTopWidth:1,borderTopColor:colors.border},pressed&&{opacity:.65}]}>
      <View style={[styles.icon,{backgroundColor:colors.raised}]}>
        <SymbolView name={icon as any} size={19} tintColor={colors.text}
          fallback={<Text style={{color:colors.text}}>•</Text>}/>
      </View>
      <View style={{flex:1}}>
        <Text style={[styles.rowTitle,{color:colors.text}]}>{label}</Text>
        {!!detail&&<Text style={[styles.detail,{color:colors.secondary}]}>{detail}</Text>}
      </View>
      <Text style={{color:colors.secondary,fontSize:22}}>›</Text>
    </Pressable>
  );
  const group=(items:RowProps[])=>(
    <View style={[styles.group,{backgroundColor:colors.surface,borderColor:colors.border}]}>
      {items.map(row)}
    </View>
  );
  const signOut=()=>Alert.alert('Sign out of OVRLEE?',undefined,[
    {text:'Cancel',style:'cancel'},
    {text:'Sign out',style:'destructive',onPress:async()=>{
      await unregisterPushNotifications();
      await supabase.auth.signOut();
      router.replace('/login');
    }}
  ]);
  const sendBetaFeedback = () => {
    const subject = encodeURIComponent('OVRLEE beta feedback');
    const body = encodeURIComponent(
      'What were you trying to do?\n\nWhat happened?\n\nWhat should have happened?\n\n' +
      'Music service (Apple Music / Spotify):\nAppearance (Light / Dark / System):\n\n' +
      'Optional: attach a screenshot. Please avoid including passwords or private messages.'
    );
    void Linking.openURL(`mailto:support@ovrlee.com?subject=${subject}&body=${body}`)
      .catch(() => Alert.alert('Beta feedback', 'Email support@ovrlee.com with your feedback.'));
  };
  const choices:AppearancePreference[]=['system','light','dark'];
  return <SafeAreaView style={[styles.screen,{backgroundColor:colors.background}]}>
    <View style={[styles.header,{borderColor:colors.border}]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to profile" onPress={()=>router.back()} hitSlop={12}>
        <Text style={{fontSize:28,color:colors.text}}>‹</Text>
      </Pressable>
      <Text style={[styles.headerTitle,{color:colors.text}]}>Settings and activity</Text>
      <View style={{width:20}}/>
    </View>
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={{color:colors.secondary,fontSize:14}}>Make OVRLEE yours.</Text>
      <Text style={[styles.section,{color:colors.secondary}]}>YOUR ACCOUNT</Text>
      {group([
        {icon:'person.crop.circle',label:'Edit profile',detail:'Photo, bio, your Overly and city',onPress:()=>router.push('/edit-profile'),first:true},
        {icon:'square.and.arrow.up',label:'Share your music taste',detail:'Create a shareable Taste Card',onPress:()=>router.push('/taste-card')},
        {icon:'location.circle',label:'Nearby privacy',detail:'Control where people can discover you',onPress:()=>router.push('/edit-profile')},
      ])}
      <Text style={[styles.section,{color:colors.secondary}]}>APPEARANCE</Text>
      <View style={[styles.group,{backgroundColor:colors.surface,borderColor:colors.border,padding:14}]}>
        <Text style={[styles.rowTitle,{color:colors.text}]}>App theme</Text>
        <Text style={[styles.detail,{color:colors.secondary,marginBottom:12}]}>
          Use your phone's appearance or choose a theme.
        </Text>
        <View style={{flexDirection:'row',gap:8}}>
          {choices.map(choice=>(
            <Pressable key={choice} accessibilityRole="radio"
              accessibilityState={{selected:preference===choice}}
              onPress={()=>void setPreference(choice)}
              style={[styles.choice,{borderColor:preference===choice?colors.accent:colors.border,
                backgroundColor:preference===choice?colors.raised:colors.surface}]}>
              <Text style={{color:preference===choice?colors.accent:colors.text,fontWeight:'800',fontSize:13}}>
                {choice==='system'?'System':choice==='light'?'Light':'Dark'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Pressable accessibilityRole="switch" accessibilityState={{checked:introEnabled}}
        onPress={()=>void toggleIntro()}
        style={[styles.group,{backgroundColor:colors.surface,borderColor:colors.border,
          paddingHorizontal:16,paddingVertical:14,marginTop:10,
          flexDirection:'row',alignItems:'center',gap:10}]}>
        <View style={{flex:1}}>
          <Text style={[styles.rowTitle,{color:colors.text}]}>Opening animation</Text>
          <Text style={[styles.detail,{color:colors.secondary}]}>Show OVRLEE's intro when entering the app.</Text>
        </View>
        <Text style={{color:colors.accent,fontWeight:'900'}}>{introEnabled?'ON':'OFF'}</Text>
      </Pressable>
      <Text style={[styles.section,{color:colors.secondary}]}>MUSIC</Text>
      {group([
        {icon:'music.note',label:'Music service',detail:'Where songs open',onPress:()=>router.push('/music-settings'),first:true},
        ...(service==='spotify' ? [{icon:'music.note.list',label:'My Spotify playlists',
          detail:'Your public playlist showcase',onPress:()=>router.push('/spotify-showcase')}] : []),
      ])}
      <Text style={[styles.section,{color:colors.secondary}]}>ACTIVITY</Text>
      {group([
        {icon:'bell',label:'Notifications',detail:'Replies, likes, follows and messages',onPress:()=>router.push('/notification-settings'),first:true},
        {icon:'bookmark',label:'Your activity',detail:'Private saved posts, likes and comment history',onPress:()=>router.push('/post-collections')}
      ])}
      <Text style={[styles.section,{color:colors.secondary}]}>APP UPDATES</Text>
      {group([
        {icon:'arrow.clockwise.circle',label:'Version & updates',
          detail:'Check which build and update channel your iPhone is running',
          onPress:()=>router.push('/update-status'),first:true},
      ])}
      <Text style={[styles.section,{color:colors.secondary}]}>COMMUNITY</Text>
      {group([
        {icon:'hand.raised',label:'Community guidelines',detail:'Safe music conversations, reporting and blocking',onPress:()=>router.push('/community-guidelines'),first:true},
        {icon:'bubble.left.and.text.bubble.right',label:'Send beta feedback',
          detail:'Report a bug or share what feels confusing',onPress:sendBetaFeedback},
        {icon:'envelope',label:'Contact support',detail:'support@ovrlee.com',onPress:()=>void Linking.openURL('mailto:support@ovrlee.com?subject=OVRLEE%20support').catch(()=>Alert.alert('Contact support','Email support@ovrlee.com'))}
      ])}
      <Text style={[styles.section,{color:colors.secondary}]}>ACCOUNT</Text>
      {group([
        {icon:'trash',label:'Delete account',detail:'Permanently remove your OVRLEE account and data',
          onPress:()=>router.push('/delete-account'),first:true}
      ])}
      <Pressable onPress={signOut} accessibilityRole="button"
        style={[styles.signOut,{borderColor:colors.border}]}>
        <Text style={{color:'#C75D66',fontWeight:'800'}}>Sign out</Text>
      </Pressable>
      <View style={{alignItems:'center',marginTop:38}}>
        <Text style={{color:colors.text,fontWeight:'900',letterSpacing:2}}>OVRLEE <Text style={{color:colors.accent}}>✦</Text></Text>
        <Text style={[styles.detail,{color:colors.secondary}]}>Music is better when it's shared.</Text>
        <Pressable accessibilityRole="link" accessibilityLabel="GeoNames city data attribution"
          onPress={()=>void Linking.openURL('https://www.geonames.org/about.html')}>
          <Text style={{color:colors.secondary,fontSize:10,marginTop:15,textAlign:'center'}}>
            City directory: GeoNames · CC BY 4.0
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  </SafeAreaView>;
}
const styles=StyleSheet.create({
  screen:{flex:1},
  header:{height:60,paddingHorizontal:20,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1},
  headerTitle:{fontSize:17,fontWeight:'900'},
  content:{padding:20,paddingBottom:90},
  section:{fontSize:11,fontWeight:'900',letterSpacing:1.4,marginTop:26,marginBottom:12,marginLeft:4},
  group:{borderWidth:1,borderRadius:16,paddingHorizontal:14},
  row:{minHeight:68,flexDirection:'row',alignItems:'center',gap:12,paddingVertical:14},
  icon:{width:36,height:36,borderRadius:10,alignItems:'center',justifyContent:'center'},
  rowTitle:{fontSize:14,fontWeight:'800'},
  detail:{fontSize:11,lineHeight:17,marginTop:5},
  choice:{flex:1,paddingVertical:13,alignItems:'center',borderRadius:12,borderWidth:1},
  signOut:{marginTop:30,borderRadius:13,borderWidth:1,padding:17,alignItems:'center'}
});
