import * as ImagePicker from 'expo-image-picker';
import { ActionSheetIOS, Alert, Platform } from 'react-native';
import type { Scheme } from '@/theme';
import type { Strings } from './i18n';

export type PhotoSource = 'camera' | 'library';

/** Opens the camera or the photo library. Null when nothing was picked; problems are explained in an alert. */
export async function pickPhoto(source: PhotoSource, t: Strings): Promise<string | null> {
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(t.form.noCameraTitle, t.form.noCameraBody);
        return null;
      }
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [4, 3] };
    const result =
      source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    return result.canceled ? null : result.assets[0]?.uri ?? null;
  } catch {
    Alert.alert(
      source === 'camera' ? t.form.cameraUnavailableTitle : t.form.libraryErrorTitle,
      source === 'camera' ? t.form.cameraUnavailableBody : t.form.libraryErrorBody,
    );
    return null;
  }
}

/** Asks where the photo comes from: an action sheet on iOS, a dialog on Android. */
export function askPhotoSource(t: Strings, scheme: Scheme, onPick: (source: PhotoSource) => void) {
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      { options: [t.form.takePhoto, t.form.choosePhoto, t.common.cancel], cancelButtonIndex: 2, userInterfaceStyle: scheme },
      (index) => {
        if (index === 0) onPick('camera');
        if (index === 1) onPick('library');
      },
    );
    return;
  }
  Alert.alert(
    t.route.addPhoto,
    undefined,
    [
      { text: t.common.cancel, style: 'cancel' },
      { text: t.form.choosePhoto, onPress: () => onPick('library') },
      { text: t.form.takePhoto, onPress: () => onPick('camera') },
    ],
    { cancelable: true },
  );
}
