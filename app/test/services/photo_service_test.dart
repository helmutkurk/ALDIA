import 'dart:ui' as ui;

import 'package:aldia_app/services/photo_service.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:image_picker/image_picker.dart';

class RecordingPicker extends ImagePicker {
  ImageSource? source;
  double? width;
  double? height;
  int? quality;
  bool? fullMetadata;
  XFile? file;

  @override
  Future<XFile?> pickImage({
    required ImageSource source,
    double? maxWidth,
    double? maxHeight,
    int? imageQuality,
    CameraDevice preferredCameraDevice = CameraDevice.rear,
    bool requestFullMetadata = true,
  }) async {
    this.source = source;
    width = maxWidth;
    height = maxHeight;
    quality = imageQuality;
    fullMetadata = requestFullMetadata;
    return file;
  }
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  const fakeCamera = bool.fromEnvironment('DEV_FAKE_CAMERA');

  tearDown(() => debugDefaultTargetPlatformOverride = null);

  for (final platform in [TargetPlatform.android, TargetPlatform.iOS]) {
    test('$platform always requests the live camera', () async {
      debugDefaultTargetPlatformOverride = platform;
      final picker = RecordingPicker();
      expect(await CameraPhotoService(picker: picker).takePhoto(), isNull);
      expect(picker.source, ImageSource.camera);
      expect(picker.width, 1280);
      expect(picker.height, 1280);
      expect(picker.quality, 85);
      expect(picker.fullMetadata, isTrue);
    });
  }

  test('camera bytes including metadata are not re-encoded in Dart', () async {
    debugDefaultTargetPlatformOverride = TargetPlatform.android;
    final bytes = Uint8List.fromList([
      0xff,
      0xd8,
      0xff,
      0xe1,
      ...'Exif'.codeUnits,
    ]);
    final picker = RecordingPicker()
      ..file = XFile.fromData(bytes, name: 'camera.jpg');
    final photo = (await CameraPhotoService(picker: picker).takePhoto())!;
    expect(photo.bytes, bytes);
    expect(photo.capturedAt.isUtc, isTrue);
  });

  for (final size in [0, 8 * 1024 * 1024 + 1]) {
    test('an empty or oversized camera result is recoverable: $size', () async {
      debugDefaultTargetPlatformOverride = TargetPlatform.android;
      final picker = RecordingPicker()..file = XFile.fromData(Uint8List(size));
      await expectLater(
        CameraPhotoService(picker: picker).takePhoto(),
        throwsFormatException,
      );
    });
  }

  test('desktop requires the explicit debug demo flag', () async {
    debugDefaultTargetPlatformOverride = TargetPlatform.linux;
    final picker = RecordingPicker();
    final before = DateTime.now().toUtc();
    final photo = await CameraPhotoService(picker: picker).takePhoto();
    if (!fakeCamera) {
      expect(photo, isNull);
      expect(picker.source, ImageSource.camera);
      return;
    }

    expect(picker.source, isNull);
    expect(photo!.filename, 'sample.png');
    expect(photo.bytes.take(8), [137, 80, 78, 71, 13, 10, 26, 10]);
    expect(photo.capturedAt.isUtc, isTrue);
    expect(photo.capturedAt.isBefore(before), isFalse);
    final codec = await ui.instantiateImageCodec(photo.bytes);
    final frame = await codec.getNextFrame();
    expect(frame.image.width, greaterThanOrEqualTo(640));
    expect(frame.image.height, greaterThanOrEqualTo(480));
    frame.image.dispose();
    codec.dispose();
  });
}
