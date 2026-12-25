import { router } from 'expo-router';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type BottomNavProps = {
  editorial?: boolean;
  active:
    | 'now'
    | 'discover'
    | 'radar'
    | 'messages'
    | 'profile';
};

export default function BottomNav({
  active,
  editorial = false,
}: BottomNavProps) {
  const goTo = (
    destination:
      | '/now'
      | '/concerts'
      | '/messages'
      | '/my-profile'
  ) => {
    router.replace(destination);
  };

  return (
    <View style={[styles.container, editorial && styles.editorialContainer]}>
      <Pressable
        style={styles.item}
        onPress={() => goTo('/now')}
      >
        <Text
          style={[
            styles.icon,
            editorial && styles.editorialInactive,
            active === 'now' && (editorial ? styles.editorialActive : styles.active),
          ]}
        >
          ◉
        </Text>

        <Text
          style={[
            styles.label,
            editorial && styles.editorialInactive,
            active === 'now' && (editorial ? styles.editorialActive : styles.active),
          ]}
        >
          HOME
        </Text>
      </Pressable>

      <Pressable
        style={styles.item}
        onPress={() => goTo('/concerts')}
      >
        <Text
          style={[
            styles.icon,
            editorial && styles.editorialInactive,
            (active === 'radar' || active === 'discover') && (editorial ? styles.editorialActive : styles.active),
          ]}
        >
          ◎
        </Text>

        <Text
          style={[
            styles.label,
            editorial && styles.editorialInactive,
            (active === 'radar' || active === 'discover') && (editorial ? styles.editorialActive : styles.active),
          ]}
        >
          RADAR
        </Text>
      </Pressable>

      <Pressable
        style={styles.createWrap}
        onPress={() => router.push('/create-post')}
      >
        {({ pressed }) => (
          <View
            style={[
              styles.createButton,
              editorial && styles.editorialCreate,
              pressed && styles.createButtonPressed,
            ]}
          >
            <Text style={[styles.createText, editorial && styles.editorialCreateText]}>+</Text>
          </View>
        )}
      </Pressable>

      <Pressable
        style={styles.item}
        onPress={() => goTo('/messages')}
      >
        <Text
          style={[
            styles.icon,
            editorial && styles.editorialInactive,
            active === 'messages' && (editorial ? styles.editorialActive : styles.active),
          ]}
        >
          ◫
        </Text>

        <Text
          style={[
            styles.label,
            editorial && styles.editorialInactive,
            active === 'messages' && (editorial ? styles.editorialActive : styles.active),
          ]}
        >
          MESSAGES
        </Text>
      </Pressable>

      <Pressable
        style={styles.item}
        onPress={() => goTo('/my-profile')}
      >
        <Text
          style={[
            styles.icon,
            editorial && styles.editorialInactive,
            active === 'profile' && (editorial ? styles.editorialActive : styles.active),
          ]}
        >
          ○
        </Text>

        <Text
          style={[
            styles.label,
            editorial && styles.editorialInactive,
            active === 'profile' && (editorial ? styles.editorialActive : styles.active),
          ]}
        >
          ME
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  editorialContainer: { backgroundColor: '#F4F1EB', borderTopColor: '#D8D1C5' },
  editorialInactive: { color: '#645F55' },
  editorialActive: { color: '#25241F' },
  editorialCreate: { backgroundColor: '#25241F' },
  editorialCreateText: { color: '#FFFFFF' },
  container: {
    height: 78,
    borderTopWidth: 1,
    borderTopColor: '#202020',
    backgroundColor: '#090909',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 5,
    paddingTop: 8,
    paddingBottom: 5,
  },

  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  icon: {
    color: '#555555',
    fontSize: 22,
    lineHeight: 24,
  },

  label: {
    color: '#555555',
    fontSize: 7,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 5,
  },

  active: {
    color: '#FFFFFF',
  },

  createWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  createButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  createButtonPressed: {
    opacity: 0.65,
    transform: [{ scale: 0.94 }],
  },

  createText: {
    color: '#000000',
    fontSize: 29,
    fontWeight: '400',
    lineHeight: 32,
  },
});