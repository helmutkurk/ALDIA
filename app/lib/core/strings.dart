import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';

import 'number_format.dart';

/// Spanish (Guatemala) source wording. Widgets use [of] for device-local text.
class S {
  const S._();

  static LocalizedStrings of(BuildContext context) =>
      Localizations.of<LocalizedStrings>(context, LocalizedStrings) ??
      const LocalizedStrings('es');

  static const delegate = AldiaStringsDelegate();

  static const appName = 'AlDía';
  static const tagline =
      'Reporta problemas de tu calle con una foto verificada';

  static const onboardingSkip = 'Omitir';
  static const onboardingStart = 'Empezar';
  static const onboardingReplay = 'Ver la guía de nuevo';
  static const onboardingInfo = 'Guía de AlDía';
  static const onboardingTitles = [
    'Inicio',
    'Explorar: mapa y lista',
    'Reportar',
    'Mis reportes',
    'Avisos',
    'Perfil',
    'Tu privacidad',
  ];
  static const onboardingBodies = [
    'Desde Inicio puedes reportar un problema, explorar tu ciudad o continuar un borrador. Tu participación ayuda al municipio a conocer lo que pasa en las calles.',
    'En Inicio, toca «Ver reportes cercanos» para abrir el mapa o la lista de reportes. Filtra por categoría o estado y sigue un problema cercano para evitar reportarlo de nuevo.',
    'Usa Reportar para enviar un bache, una banqueta en mal estado o un poste de luz dañado con su ubicación. Toma una foto nueva desde un lugar seguro, con buena luz y el problema visible. No se aceptan fotos de la galería ni de personas. Así ayudas al municipio a localizar el problema.',
    'En Mis reportes puedes continuar borradores, consultar envíos pendientes y seguir el estado de los reportes enviados o que sigues. Dar seguimiento ayuda a conocer los avances en tu ciudad.',
    'En Avisos aparecen los cambios de estado detectados al actualizar tus reportes en este dispositivo. Abre esta sección y toca «Actualizar avisos» para consultar avances; todavía no hay notificaciones push.',
    'En Perfil puedes verificar tu número, consultar la información de tu cuenta y borrar tus datos locales. También puedes volver a esta guía cuando lo necesites para seguir participando.',
    'La foto y el punto del reporte son públicos. Entras con tu número de celular, que nunca se publica.',
  ];
  static String onboardingPage(int current, int total) =>
      'Página $current de $total';

  // Coach mark tours (CC-TASK-117).
  static const coachSkip = 'Saltar';
  static const coachDone = 'Entendido';
  static const coachReplay = 'Ver el recorrido de Inicio';
  static String coachStep(int current, int total) => 'Paso $current de $total';
  static const coachReportTitle = 'Reporta un problema';
  static const coachReportBody =
      'Toca aquí para enviar una foto verificada de un problema de tu calle.';
  static const coachMapTitle = 'Mira tu zona';
  static const coachMapBody =
      'Este mapa muestra los reportes cercanos. Tócalo para explorar el mapa y la lista.';
  static const coachNavReportTitle = 'Reporta desde cualquier sección';
  static const coachNavReportBody =
      'Este botón abre un reporte nuevo desde cualquier parte de la app.';
  static const coachNoticesBody =
      'Aquí aparecen los cambios de estado de tus reportes.';
  static const coachMineBody =
      'Continúa tus borradores, revisa los envíos pendientes y sigue tus reportes.';
  static const coachProfileBody =
      'Verifica tu número, cambia la apariencia y vuelve a ver este recorrido.';
  static const coachModeTitle = 'Mapa o lista';
  static const coachModeBody =
      'Cambia entre el mapa y la lista de reportes cercanos.';
  static const coachFiltersBody =
      'Muestra solo los reportes de una categoría o un estado.';
  static const coachBackBody = 'Regresa a Inicio cuando termines de explorar.';
  static const emptyNearbyHelp =
      'Si ves un problema, sé la primera persona en reportarlo.';
  static const navMap = 'Mapa';
  static const navList = 'Lista';
  static const myReports = 'Mis reportes';
  static const mineFavorites = 'Favoritos';
  static String reportsToday(int total) => total == 1
      ? 'Hoy se reportó 1 problema en tu zona'
      : 'Hoy se reportaron $total problemas en tu zona';
  static const mineUpdated = 'Actualizado';
  static const mineChanges = 'Hay cambios en tus reportes';
  static const mineNoFavorites = 'No tienes reportes favoritos';
  static const mineNoFavoritesHelp =
      'Toca el corazón de un reporte para seguirlo en este dispositivo.';
  static const mineNoMapReports =
      'No tienes reportes enviados para mostrar en el mapa';
  static const newReport = 'Reportar';
  static const retry = 'Reintentar';
  static const cancel = 'Cancelar';
  static const back = 'Atrás';
  static const next = 'Siguiente';
  static const send = 'Enviar reporte';
  static const close = 'Cerrar';

  static const stepLocation = 'Ubicación';
  static const stepCategory = 'Categoría';
  static const stepPhoto = 'Foto';
  static const stepNote = 'Detalles';

  static const locationHint = 'Toca el mapa para mover el punto del problema.';
  static const useMyLocation = 'Usar mi ubicación';
  static const locationDenied =
      'Permiso de ubicación denegado. Puedes elegir el punto en el mapa.';
  static const chooseCategory = '¿Qué tipo de problema es?';
  static const takePhoto = 'Tomar foto';
  static const retakePhoto = 'Tomar otra foto';
  static const photoRequired =
      'La foto se toma en el momento, desde la banqueta. No fotografíes personas.';
  static const noteLabel = 'Descripción (opcional)';
  static const noteHint = 'Ej. Bache grande frente a la escuela';

  static const sending = 'Enviando…';
  static const resultVerified = 'Reporte verificado';
  static const resultRejected = 'La foto no pasó la verificación';
  static const resultPending = 'Reporte recibido, verificación pendiente';
  static const resultRejectedHelp = 'Revisa los motivos y toma otra foto.';
  static const sendError = 'No se pudo enviar el reporte. Revisa tu conexión.';

  static const statusPending = 'Pendiente';
  static const statusVerified = 'Verificado';
  static const statusRejected = 'Rechazado';

  static const emptyNearby = 'Todavía no hay reportes en esta zona.';
  static const emptyMine =
      'Aún no tienes reportes. El primero que envíes aparecerá aquí.';
  static const apply = 'Aplicar';
  static const firstReport = 'Hacer mi primer reporte';
  static const emptyFiltered = 'No hay reportes con estos filtros.';
  static const clearFilters = 'Quitar filtros';
  static const sentReports = 'Enviados y seguidos';
  static const retryNow = 'Reenviar ahora';
  static const outboxWillRetry = 'Se enviará solo cuando vuelva la conexión.';
  static const deleteOutboxQuestion =
      '¿Eliminar este reporte sin enviar? Se perderá su foto.';
  static const draftBannerHelp = 'Tienes un reporte sin terminar.';
  static const mapFallback =
      'No se pudieron agrupar los reportes del mapa; se muestran uno por uno.';
  static const pinReport = 'Reporte';
  static const openCluster = 'Ver la lista de reportes';
  static String clusterSheetTitle(int count) => count == 1
      ? '1 reporte en esta zona'
      : '${clusterCount(count)} en esta zona';
  static const filtersLabel = 'Filtros de reportes';
  static const duplicateOfTitle = 'Reporte principal';
  static const viewMainReport = 'Ver el reporte principal';
  static const officialMessage = 'Mensaje del municipio';
  static const received = 'Recibido';
  static const loadError = 'No se pudieron cargar los reportes.';
  static const reportDetail = 'Detalle del reporte';
  static const checks = 'Verificación';
  static const stubNotice =
      'Verificación de prueba: aún no se clasifica la foto.';

  static const stepReview = 'Revisar y enviar';
  static const usePhoto = 'Usar esta foto';
  static const followReport = 'Seguir este reporte';
  static const following = 'Reporte guardado en Mis reportes';
  static const changeCategory = 'Cambiar categoría';
  static const adjustLocation = 'Ajustar ubicación';
  static const openSettings = 'Abrir ajustes';
  static const locationDeniedForever =
      'El permiso de ubicación está bloqueado. Abre ajustes o elige el punto en el mapa.';
  static const locationServiceOff =
      'GPS apagado. Actívalo o elige el punto en el mapa.';
  static const locationUnavailable =
      'No hay señal de ubicación. Elige el punto en el mapa.';
  static const mapOffline =
      'Sin conexión, el mapa no carga. Usa tu ubicación para marcar el punto.';
  static const poorAccuracy =
      'La ubicación tiene un margen de error de más de 50 m. Reintenta el GPS o ajusta el punto en el mapa.';
  static const confirmLocation = 'Confirmar ubicación';
  static const locating = 'Buscando ubicación…';
  static const edit = 'Editar';
  static const manualReview = 'Guardar para revisión manual';
  static const manualSaved =
      'Reporte guardado en este dispositivo. La revisión manual aún no está disponible.';
  static const waitingNetwork = 'Esperando conexión';
  static const waitingNetworkHelp =
      'Reporte guardado. Se enviará automáticamente cuando vuelva la conexión. Si se retrasa, el servidor comprobará la fecha original de la foto.';
  static const draft = 'Borrador';
  static const continueDraft = 'Continuar borrador';
  static const draftMissingPhoto = 'Borrador · falta la foto';
  static const continueShort = 'Continuar';
  static const unsent = 'Sin enviar';
  static const draftsLoadError = 'No se pudieron cargar los borradores.';
  static const verifiedPhoto = 'Foto verificada';

  /// Replaces raw coordinates wherever no address is known.
  static const pointOnMap = 'Punto marcado en el mapa';
  static String sentAgo(DateTime created, DateTime now) =>
      'Enviado ${age(created, now).replaceFirst('Hace', 'hace')}';
  static const missingPhoto =
      'La foto guardada ya no está. Toma otra foto; los demás datos se conservan.';
  static const photoError =
      'No se pudo abrir la cámara. Revisa el permiso de cámara e inténtalo de nuevo.';
  static const storageError =
      'No se pudo guardar en el dispositivo. Revisa el espacio disponible antes de salir.';
  static const deleteDraft = 'Eliminar borrador';
  static const deleteDraftQuestion = '¿Eliminar este borrador y su foto?';
  static const delete = 'Eliminar';
  static const timeline = 'Historial';
  static const nearbyHint = 'Hay reportes similares cerca de este punto.';
  static const duplicateHint =
      'Este reporte está vinculado a otro sobre el mismo problema.';
  static const allStates = 'Todos los estados';
  static const allCategories = 'Todas las categorías';
  static const filterState = 'Estado';
  static const filterCategory = 'Categoría';
  static const filtersTitle = 'Filtros';
  static const filtersHelp = 'Filtra reportes por categoría o estado.';
  static const filterSearch = 'Buscar';
  static const filterSearchHint = 'Categoría, estado o nota';
  static const allCategoriesShort = 'Todas';
  static const allStatesShort = 'Todos';
  static const applyFilters = 'Aplicar filtros';
  static const exploreMap = 'Mapa';
  static const exploreList = 'Lista';
  static const backToHome = 'Volver a Inicio';
  static const legendTitle = 'Estado';
  static const zoomIn = 'Acercar mapa';
  static const zoomOut = 'Alejar mapa';
  static const mapLoading = 'Cargando reportes de esta zona…';
  static const mapEmpty =
      'No hay reportes en esta zona. Aleja el mapa o quita filtros.';
  static const mapError =
      'No se pudieron cargar los reportes. Toca para reintentar.';
  static String mapCapped(int shown) =>
      'Mostrando los $shown más recientes. Acerca el mapa para ver más.';
  static const loadMore = 'Ver más';
  static String listShowing(int loaded, int total) =>
      'Mostrando $loaded de $total reportes';
  static String searchScope(int loaded, int total) =>
      'Buscando en $loaded de $total reportes';
  static const searchEmpty = 'Sin resultados para tu búsqueda';
  static const searchEmptyHelp = 'Prueba con otra palabra o quita la búsqueda.';
  static const viewDetail = 'Ver detalle';
  static const photoAlternative = 'Foto del problema reportado';
  static const mapAlternative =
      'Mapa de reportes. Usa Lista para consultar sin el mapa.';
  static const pinAlternative =
      'Punto del problema. Toca el mapa para ajustarlo.';
  static const pendingHelp =
      'Guardado, verificación pendiente. Puedes consultar las novedades en Mis reportes.';
  static const publicPhotoNotice =
      'La foto y el punto del reporte serán públicos. Evita incluir personas o datos privados.';

  /// A display reference only; API requests and links keep the complete id.
  static String shortReference(String id) =>
      (id.length > 8 ? id.substring(0, 8) : id).toUpperCase();

  static String reference(String id) => 'Referencia: ${shortReference(id)}';
  static String uploadSize(int bytes) =>
      'Tamaño estimado de envío: ${(bytes / 1024).ceil().humanizedCount()} KB';
  static String age(DateTime created, DateTime now) {
    final d = now.difference(created);
    if (d.inDays == 1) return 'Hace 1 día';
    if (d.inDays > 1) return 'Hace ${d.inDays} días';
    if (d.inHours > 0) return 'Hace ${d.inHours} h';
    return 'Hace ${d.inMinutes.clamp(0, 59)} min';
  }

  static String accuracy(double value) =>
      'Precisión GPS: ${value.round().humanizedCount()} m';
  static String clusterCount(int count) => '${count.humanizedCount()} reportes';
  static String stepProgress(int current, int total) =>
      'Paso $current de $total';
  static String photoLabel(String category, String state) =>
      'Foto: $category. $state';
  static const checkTitles = {
    'place': 'Ubicación de la foto',
    'freshness': 'Fecha de la foto',
    'duplicate': 'Reporte similar',
    'category': 'Categoría de la foto',
    'image': 'Calidad de la foto',
  };
  static const checkPassed = 'Comprobación completada';
  static const checkUnknown = 'No se pudo comprobar la foto';
  static const checkUnknownFix = 'Toma otra foto e inténtalo de nuevo.';
  static const placeReason = 'La foto parece tomada lejos del punto marcado.';
  static const placeFix = 'Acércate al problema o ajusta el punto en el mapa.';
  static const freshnessReason = 'La foto es demasiado antigua.';
  static const freshnessFix = 'Toma una foto nueva ahora.';
  static const duplicateReason = 'Ya existe un reporte similar aquí.';
  static const duplicateFix =
      'Consulta el reporte cercano y síguelo si es el mismo problema.';
  static String categoryReason(String category) =>
      'La foto no parece mostrar: $category.';
  static const categoryFix =
      'Cambia la categoría o toma otra foto que muestre el problema.';
  static const imageReason =
      'No se pudo leer la foto o no tiene suficiente detalle.';
  static const imageFix =
      'Acércate y mantén el celular quieto, con buena luz y el problema visible.';
}

/// Context-scoped strings: no global locale or persisted translated data.
class LocalizedStrings {
  const LocalizedStrings(this.languageCode);
  final String languageCode;
  bool get isEnglish => languageCode == 'en';

  /// Use only for app-owned wording; API notes and addresses stay untouched.
  String text(String spanish) =>
      isEnglish ? englishStrings[spanish] ?? spanish : spanish;
  String get appName => text(S.appName);
  String get tagline => text(S.tagline);
  String get onboardingSkip => text(S.onboardingSkip);
  String get onboardingStart => text(S.onboardingStart);
  String get onboardingReplay => text(S.onboardingReplay);
  String get onboardingInfo => text(S.onboardingInfo);
  List<String> get onboardingTitles => S.onboardingTitles.map(text).toList();
  List<String> get onboardingBodies => S.onboardingBodies.map(text).toList();
  String get emptyNearbyHelp => text(S.emptyNearbyHelp);
  String get navMap => text(S.navMap);
  String get navList => text(S.navList);
  String get myReports => text(S.myReports);
  String get mineFavorites => text(S.mineFavorites);
  String get mineUpdated => text(S.mineUpdated);
  String get mineChanges => text(S.mineChanges);
  String get mineNoFavorites => text(S.mineNoFavorites);
  String get mineNoFavoritesHelp => text(S.mineNoFavoritesHelp);
  String get mineNoMapReports => text(S.mineNoMapReports);
  String get newReport => text(S.newReport);
  String get retry => text(S.retry);
  String get cancel => text(S.cancel);
  String get back => text(S.back);
  String get next => text(S.next);
  String get send => text(S.send);
  String get close => text(S.close);
  String get stepLocation => text(S.stepLocation);
  String get stepCategory => text(S.stepCategory);
  String get stepPhoto => text(S.stepPhoto);
  String get stepNote => text(S.stepNote);
  String get locationHint => text(S.locationHint);
  String get useMyLocation => text(S.useMyLocation);
  String get locationDenied => text(S.locationDenied);
  String get chooseCategory => text(S.chooseCategory);
  String get takePhoto => text(S.takePhoto);
  String get retakePhoto => text(S.retakePhoto);
  String get photoRequired => text(S.photoRequired);
  String get noteLabel => text(S.noteLabel);
  String get noteHint => text(S.noteHint);
  String get sending => text(S.sending);
  String get resultVerified => text(S.resultVerified);
  String get resultRejected => text(S.resultRejected);
  String get resultPending => text(S.resultPending);
  String get resultRejectedHelp => text(S.resultRejectedHelp);
  String get sendError => text(S.sendError);
  String get statusPending => text(S.statusPending);
  String get statusVerified => text(S.statusVerified);
  String get statusRejected => text(S.statusRejected);
  String get emptyNearby => text(S.emptyNearby);
  String get emptyMine => text(S.emptyMine);
  String get apply => text(S.apply);
  String get firstReport => text(S.firstReport);
  String get emptyFiltered => text(S.emptyFiltered);
  String get clearFilters => text(S.clearFilters);
  String get sentReports => text(S.sentReports);
  String get retryNow => text(S.retryNow);
  String get outboxWillRetry => text(S.outboxWillRetry);
  String get deleteOutboxQuestion => text(S.deleteOutboxQuestion);
  String get draftBannerHelp => text(S.draftBannerHelp);
  String get mapFallback => text(S.mapFallback);
  String get pinReport => text(S.pinReport);
  String get openCluster => text(S.openCluster);
  String get filtersLabel => text(S.filtersLabel);
  String get duplicateOfTitle => text(S.duplicateOfTitle);
  String get viewMainReport => text(S.viewMainReport);
  String get officialMessage => text(S.officialMessage);
  String get received => text(S.received);
  String get loadError => text(S.loadError);
  String get reportDetail => text(S.reportDetail);
  String get checks => text(S.checks);
  String get stubNotice => text(S.stubNotice);
  String get stepReview => text(S.stepReview);
  String get usePhoto => text(S.usePhoto);
  String get followReport => text(S.followReport);
  String get following => text(S.following);
  String get changeCategory => text(S.changeCategory);
  String get adjustLocation => text(S.adjustLocation);
  String get openSettings => text(S.openSettings);
  String get locationDeniedForever => text(S.locationDeniedForever);
  String get locationServiceOff => text(S.locationServiceOff);
  String get locationUnavailable => text(S.locationUnavailable);
  String get mapOffline => text(S.mapOffline);
  String get poorAccuracy => text(S.poorAccuracy);
  String get confirmLocation => text(S.confirmLocation);
  String get locating => text(S.locating);
  String get edit => text(S.edit);
  String get manualReview => text(S.manualReview);
  String get manualSaved => text(S.manualSaved);
  String get waitingNetwork => text(S.waitingNetwork);
  String get waitingNetworkHelp => text(S.waitingNetworkHelp);
  String get draft => text(S.draft);
  String get continueDraft => text(S.continueDraft);
  String get draftMissingPhoto => text(S.draftMissingPhoto);
  String get continueShort => text(S.continueShort);
  String get unsent => text(S.unsent);
  String get draftsLoadError => text(S.draftsLoadError);
  String get verifiedPhoto => text(S.verifiedPhoto);
  String get pointOnMap => text(S.pointOnMap);
  String get missingPhoto => text(S.missingPhoto);
  String get photoError => text(S.photoError);
  String get storageError => text(S.storageError);
  String get deleteDraft => text(S.deleteDraft);
  String get deleteDraftQuestion => text(S.deleteDraftQuestion);
  String get delete => text(S.delete);
  String get timeline => text(S.timeline);
  String get nearbyHint => text(S.nearbyHint);
  String get duplicateHint => text(S.duplicateHint);
  String get allStates => text(S.allStates);
  String get allCategories => text(S.allCategories);
  String get filterState => text(S.filterState);
  String get filterCategory => text(S.filterCategory);
  String get filtersTitle => text(S.filtersTitle);
  String get filtersHelp => text(S.filtersHelp);
  String get filterSearch => text(S.filterSearch);
  String get filterSearchHint => text(S.filterSearchHint);
  String get allCategoriesShort => text(S.allCategoriesShort);
  String get allStatesShort => text(S.allStatesShort);
  String get applyFilters => text(S.applyFilters);
  String get exploreMap => text(S.exploreMap);
  String get exploreList => text(S.exploreList);
  String get backToHome => text(S.backToHome);
  String get legendTitle => text(S.legendTitle);
  String get zoomIn => text(S.zoomIn);
  String get zoomOut => text(S.zoomOut);
  String get mapLoading => text(S.mapLoading);
  String get mapEmpty => text(S.mapEmpty);
  String get mapError => text(S.mapError);
  String get loadMore => text(S.loadMore);
  String get searchEmpty => text(S.searchEmpty);
  String get searchEmptyHelp => text(S.searchEmptyHelp);
  String get viewDetail => text(S.viewDetail);
  String get photoAlternative => text(S.photoAlternative);
  String get mapAlternative => text(S.mapAlternative);
  String get pinAlternative => text(S.pinAlternative);
  String get pendingHelp => text(S.pendingHelp);
  String get publicPhotoNotice => text(S.publicPhotoNotice);
  Map<String, String> get checkTitles =>
      S.checkTitles.map((key, value) => MapEntry(key, text(value)));
  String get checkPassed => text(S.checkPassed);
  String get checkUnknown => text(S.checkUnknown);
  String get checkUnknownFix => text(S.checkUnknownFix);
  String get placeReason => text(S.placeReason);
  String get placeFix => text(S.placeFix);
  String get freshnessReason => text(S.freshnessReason);
  String get freshnessFix => text(S.freshnessFix);
  String get duplicateReason => text(S.duplicateReason);
  String get duplicateFix => text(S.duplicateFix);
  String get categoryFix => text(S.categoryFix);
  String get imageReason => text(S.imageReason);
  String get imageFix => text(S.imageFix);

  String onboardingPage(int current, int total) =>
      isEnglish ? 'Page $current of $total' : S.onboardingPage(current, total);
  String coachStep(int current, int total) =>
      isEnglish ? 'Step $current of $total' : S.coachStep(current, total);
  String reportsToday(int total) => isEnglish
      ? '${total == 1 ? '1 problem' : '$total problems'} reported in your area today'
      : S.reportsToday(total);
  String clusterSheetTitle(int count) => isEnglish
      ? '${count == 1 ? '1 report' : clusterCount(count)} in this area'
      : S.clusterSheetTitle(count);
  String sentAgo(DateTime created, DateTime now) =>
      isEnglish ? 'Sent ${age(created, now)}' : S.sentAgo(created, now);
  String mapCapped(int shown) => isEnglish
      ? 'Showing the $shown most recent. Zoom in to see more.'
      : S.mapCapped(shown);
  String listShowing(int loaded, int total) => isEnglish
      ? 'Showing $loaded of $total ${total == 1 ? 'report' : 'reports'}'
      : S.listShowing(loaded, total);
  String searchScope(int loaded, int total) => isEnglish
      ? 'Searching $loaded of $total ${total == 1 ? 'report' : 'reports'}'
      : S.searchScope(loaded, total);
  String reference(String id) =>
      isEnglish ? 'Reference: ${S.shortReference(id)}' : S.reference(id);
  String uploadSize(int bytes) => isEnglish
      ? 'Estimated upload size: ${(bytes / 1024).ceil().humanizedCount()} KB'
      : S.uploadSize(bytes);
  String age(DateTime created, DateTime now) {
    if (!isEnglish) return S.age(created, now);
    final d = now.difference(created);
    if (d.inDays > 0) {
      return '${d.inDays} ${d.inDays == 1 ? 'day' : 'days'} ago';
    }
    if (d.inHours > 0) {
      return '${d.inHours} ${d.inHours == 1 ? 'hour' : 'hours'} ago';
    }
    final minutes = d.inMinutes.clamp(0, 59);
    return '$minutes ${minutes == 1 ? 'minute' : 'minutes'} ago';
  }

  String accuracy(double value) => isEnglish
      ? 'GPS accuracy: ${value.round().humanizedCount()} m'
      : S.accuracy(value);
  String clusterCount(int count) => isEnglish
      ? '${count.humanizedCount()} ${count == 1 ? 'report' : 'reports'}'
      : S.clusterCount(count);
  String stepProgress(int current, int total) =>
      isEnglish ? 'Step $current of $total' : S.stepProgress(current, total);
  String photoLabel(String category, String state) =>
      isEnglish ? 'Photo: $category. $state' : S.photoLabel(category, state);
  String categoryReason(String category) => isEnglish
      ? 'The photo does not seem to show: $category.'
      : S.categoryReason(category);
  String resolvedReports(int count) =>
      isEnglish && count == 1 ? 'resolved report' : text('reportes resueltos');
  String resendIn(int seconds) =>
      isEnglish ? 'Resend in $seconds s' : 'Reenviar en $seconds s';
  String shareMessage(String url) => isEnglish
      ? 'See this report on AlDía: $url'
      : 'Mira este reporte en AlDía: $url';
}

class AldiaStringsDelegate extends LocalizationsDelegate<LocalizedStrings> {
  const AldiaStringsDelegate();
  @override
  bool isSupported(Locale locale) => ['es', 'en'].contains(locale.languageCode);
  @override
  Future<LocalizedStrings> load(Locale locale) =>
      SynchronousFuture(LocalizedStrings(locale.languageCode));
  @override
  bool shouldReload(AldiaStringsDelegate old) => false;
}

/// English translations keyed by exact Spanish source wording.
const Map<String, String> englishStrings = {
  'DEMOSTRACIÓN · IMAGEN SINTÉTICA': 'DEMO · SYNTHETIC IMAGE',
  "AlDía": "AlDía",
  "Reporta problemas de tu calle con una foto verificada":
      "Report street problems with a verified photo",
  "Omitir": "Skip",
  "Empezar": "Get started",
  "Ver la guía de nuevo": "View the guide again",
  "Guía de AlDía": "AlDía guide",
  "Saltar": "Skip",
  "Ver el recorrido de Inicio": "View the Home tour",
  "Reporta un problema": "Report a problem",
  "Toca aquí para enviar una foto verificada de un problema de tu calle.":
      "Tap here to send a verified photo of a problem on your street.",
  "Mira tu zona": "See your area",
  "Este mapa muestra los reportes cercanos. Tócalo para explorar el mapa y la lista.":
      "This map shows nearby reports. Tap it to explore the map and the list.",
  "Reporta desde cualquier sección": "Report from any section",
  "Este botón abre un reporte nuevo desde cualquier parte de la app.":
      "This button starts a new report from anywhere in the app.",
  "Aquí aparecen los cambios de estado de tus reportes.":
      "Status changes of your reports show up here.",
  "Continúa tus borradores, revisa los envíos pendientes y sigue tus reportes.":
      "Continue your drafts, check pending uploads and follow your reports.",
  "Verifica tu número, cambia la apariencia y vuelve a ver este recorrido.":
      "Verify your number, change the appearance and view this tour again.",
  "Mapa o lista": "Map or list",
  "Cambia entre el mapa y la lista de reportes cercanos.":
      "Switch between the map and the list of nearby reports.",
  "Muestra solo los reportes de una categoría o un estado.":
      "Show only the reports of one category or status.",
  "Regresa a Inicio cuando termines de explorar.":
      "Go back to Home when you are done exploring.",
  "Si ves un problema, sé la primera persona en reportarlo.":
      "If you see a problem, be the first to report it.",
  "Mapa": "Map",
  "Lista": "List",
  "Mis reportes": "My reports",
  "Favoritos": "Favorites",
  "Actualizado": "Updated",
  "Hay cambios en tus reportes": "Your reports have updates",
  "No tienes reportes favoritos": "You have no favorite reports",
  "Toca el corazón de un reporte para seguirlo en este dispositivo.":
      "Tap a report's heart to follow it on this device.",
  "No tienes reportes enviados para mostrar en el mapa":
      "You have no submitted reports to show on the map",
  "Reportar": "Report",
  "Reintentar": "Try again",
  "Cancelar": "Cancel",
  "Atrás": "Back",
  "Siguiente": "Next",
  "Enviar reporte": "Send report",
  "Cerrar": "Close",
  "Ubicación": "Location",
  "Categoría": "Category",
  "Foto": "Photo",
  "Detalles": "Details",
  "Toca el mapa para mover el punto del problema.":
      "Tap the map to move the problem's pin.",
  "Usar mi ubicación": "Use my location",
  "Permiso de ubicación denegado. Puedes elegir el punto en el mapa.":
      "Location permission denied. You can choose a point on the map.",
  "¿Qué tipo de problema es?": "What type of problem is it?",
  "Tomar foto": "Take photo",
  "Tomar otra foto": "Take another photo",
  "La foto se toma en el momento, desde la banqueta. No fotografíes personas.":
      "Take the photo now, from the sidewalk. Do not photograph people.",
  "Descripción (opcional)": "Description (optional)",
  "Ej. Bache grande frente a la escuela":
      "E.g. Large pothole in front of the school",
  "Enviando…": "Sending…",
  "Reporte verificado": "Report verified",
  "La foto no pasó la verificación": "The photo could not be verified",
  "Reporte recibido, verificación pendiente":
      "Report received, verification pending",
  "Revisa los motivos y toma otra foto.":
      "Check the reasons and take another photo.",
  "No se pudo enviar el reporte. Revisa tu conexión.":
      "Could not send the report. Check your connection.",
  "Pendiente": "Pending",
  "Verificado": "Verified",
  "Rechazado": "Rejected",
  "Todavía no hay reportes en esta zona.":
      "There are no reports in this area yet.",
  "Aún no tienes reportes. El primero que envíes aparecerá aquí.":
      "You have no reports yet. Your first report will appear here.",
  "Aplicar": "Apply",
  "Hacer mi primer reporte": "Make my first report",
  "No hay reportes con estos filtros.": "No reports match these filters.",
  "Quitar filtros": "Clear filters",
  "Enviados y seguidos": "Submitted and followed",
  "Reenviar ahora": "Send again now",
  "Se enviará solo cuando vuelva la conexión.":
      "It will send automatically when you reconnect.",
  "¿Eliminar este reporte sin enviar? Se perderá su foto.":
      "Delete this unsent report? Its photo will be lost.",
  "Tienes un reporte sin terminar.": "You have an unfinished report.",
  "No se pudieron agrupar los reportes del mapa; se muestran uno por uno.":
      "Could not group map reports; showing them individually.",
  "Reporte": "Report",
  "Ver la lista de reportes": "View the report list",
  "Filtros de reportes": "Report filters",
  "Reporte principal": "Main report",
  "Ver el reporte principal": "View the main report",
  "Mensaje del municipio": "Message from the municipality",
  "Recibido": "Received",
  "No se pudieron cargar los reportes.": "Could not load reports.",
  "Detalle del reporte": "Report details",
  "Verificación": "Verification",
  "Verificación de prueba: aún no se clasifica la foto.":
      "Test verification: photos are not classified yet.",
  "Revisar y enviar": "Review and send",
  "Usar esta foto": "Use this photo",
  "Seguir este reporte": "Follow this report",
  "Reporte guardado en Mis reportes": "Report saved in My reports",
  "Cambiar categoría": "Change category",
  "Ajustar ubicación": "Adjust location",
  "Abrir ajustes": "Open settings",
  "El permiso de ubicación está bloqueado. Abre ajustes o elige el punto en el mapa.": "Location permission is blocked. Open settings or choose a point on the map.",
  "GPS apagado. Actívalo o elige el punto en el mapa.":
      "GPS is off. Turn it on or choose a point on the map.",
  "No hay señal de ubicación. Elige el punto en el mapa.":
      "No location signal. Choose a point on the map.",
  "Sin conexión, el mapa no carga. Usa tu ubicación para marcar el punto.":
      "Offline: the map cannot load. Use your location to mark the point.",
  "La ubicación tiene un margen de error de más de 50 m. Reintenta el GPS o ajusta el punto en el mapa.": "Location accuracy is over 50 m. Try GPS again or adjust the point on the map.",
  "Confirmar ubicación": "Confirm location",
  "Buscando ubicación…": "Finding location…",
  "Editar": "Edit",
  "Guardar para revisión manual": "Save for manual review",
  "Reporte guardado en este dispositivo. La revisión manual aún no está disponible.":
      "Report saved on this device. Manual review is not available yet.",
  "Esperando conexión": "Waiting for connection",
  "Reporte guardado. Se enviará automáticamente cuando vuelva la conexión. Si se retrasa, el servidor comprobará la fecha original de la foto.": "Report saved. It will send automatically when you reconnect. If delayed, the server will check the photo's original date.",
  "Borrador": "Draft",
  "Continuar borrador": "Continue draft",
  "Borrador · falta la foto": "Draft · photo missing",
  "Continuar": "Continue",
  "Usa tu ubicación": "Use your location",
  "AlDía la usa para mostrarte los reportes cerca de ti y ubicar los problemas que reportas. Solo se publica el punto de cada reporte que envías.": "AlDía uses it to show reports near you and to place the problems you report. Only the point of each report you send is published.",
  "Ahora no": "Not now",
  "Sin enviar": "Unsent",
  "No se pudieron cargar los borradores.": "Could not load drafts.",
  "Foto verificada": "Verified photo",
  "Punto marcado en el mapa": "Point marked on the map",
  "La foto guardada ya no está. Toma otra foto; los demás datos se conservan.":
      "The saved photo is missing. Take another; your other details are saved.",
  "No se pudo abrir la cámara. Revisa el permiso de cámara e inténtalo de nuevo.":
      "Could not open the camera. Check camera permission and try again.",
  "No se pudo guardar en el dispositivo. Revisa el espacio disponible antes de salir.":
      "Could not save on this device. Check available storage before leaving.",
  "Eliminar borrador": "Delete draft",
  "¿Eliminar este borrador y su foto?": "Delete this draft and its photo?",
  "Eliminar": "Delete",
  "Historial": "History",
  "Hay reportes similares cerca de este punto.":
      "There are similar reports near this point.",
  "Este reporte está vinculado a otro sobre el mismo problema.":
      "This report is linked to another about the same problem.",
  "Todos los estados": "All statuses",
  "Todas las categorías": "All categories",
  "Estado": "Status",
  "Filtros": "Filters",
  "Filtra reportes por categoría o estado.":
      "Filter reports by category or status.",
  "Buscar": "Search",
  "Categoría, estado o nota": "Category, status or note",
  "Todas": "All",
  "Todos": "All",
  "Aplicar filtros": "Apply filters",
  "Volver a Inicio": "Back to Home",
  "Acercar mapa": "Zoom in",
  "Alejar mapa": "Zoom out",
  "Cargando reportes de esta zona…": "Loading reports in this area…",
  "No hay reportes en esta zona. Aleja el mapa o quita filtros.":
      "No reports in this area. Zoom out or clear filters.",
  "No se pudieron cargar los reportes. Toca para reintentar.":
      "Could not load reports. Tap to try again.",
  "Ver más": "View more",
  "Sin resultados para tu búsqueda": "No search results",
  "Prueba con otra palabra o quita la búsqueda.":
      "Try another word or clear your search.",
  "Ver detalle": "View details",
  "Foto del problema reportado": "Photo of the reported problem",
  "Mapa de reportes. Usa Lista para consultar sin el mapa.":
      "Report map. Use List to browse without the map.",
  "Punto del problema. Toca el mapa para ajustarlo.":
      "Problem location. Tap the map to adjust it.",
  "Guardado, verificación pendiente. Puedes consultar las novedades en Mis reportes.":
      "Saved, verification pending. Check My reports for updates.",
  "La foto y el punto del reporte serán públicos. Evita incluir personas o datos privados.": "The photo and report location will be public. Avoid people or private information.",
  "Comprobación completada": "Check completed",
  "No se pudo comprobar la foto": "Could not verify the photo",
  "Toma otra foto e inténtalo de nuevo.": "Take another photo and try again.",
  "La foto parece tomada lejos del punto marcado.":
      "The photo seems to be taken far from the marked point.",
  "Acércate al problema o ajusta el punto en el mapa.":
      "Move closer to the problem or adjust the point on the map.",
  "La foto es demasiado antigua.": "The photo is too old.",
  "Toma una foto nueva ahora.": "Take a new photo now.",
  "Ya existe un reporte similar aquí.":
      "There is already a similar report here.",
  "Consulta el reporte cercano y síguelo si es el mismo problema.":
      "Check the nearby report and follow it if it is the same problem.",
  "Cambia la categoría o toma otra foto que muestre el problema.":
      "Change the category or take another photo showing the problem.",
  "No se pudo leer la foto o no tiene suficiente detalle.":
      "Could not read the photo or see enough detail.",
  "Acércate y mantén el celular quieto, con buena luz y el problema visible.": "Move closer and hold your phone steady, with good light and the problem visible.",
  "Inicio": "Home",
  "Avisos": "Notices",
  "Perfil": "Profile",
  "Explorar: mapa y lista": "Explore: map and list",
  "Tu privacidad": "Your privacy",
  "Aquí aparecen los cambios de estado que AlDía detecta al actualizar tus reportes en este dispositivo. Las notificaciones en tu celular todavía no están disponibles.": "Status changes AlDía finds when refreshing your reports on this device appear here. Phone notifications are not available yet.",
  "Actualizar avisos": "Refresh notices",
  "No se pudo actualizar. Los avisos guardados siguen disponibles.":
      "Could not refresh. Saved notices are still available.",
  "Todavía no tienes avisos.": "You have no notices yet.",
  "Los cambios de estado de tus reportes aparecerán aquí.":
      "Status changes for your reports will appear here.",
  "No se pudo cerrar la sesión. Inténtalo de nuevo.":
      "Could not sign out. Try again.",
  "¿Borrar mis datos de este dispositivo?": "Delete my data from this device?",
  "Se borrarán borradores y sus fotos, reportes por enviar, seguimientos, avisos y la lista de tus reportes. Los reportes ya enviados seguirán siendo públicos en el servidor.": "Drafts and their photos, unsent reports, follows, notices and your report list will be deleted. Submitted reports will stay public on the server.",
  "Borrar datos locales": "Delete local data",
  "Datos locales borrados.": "Local data deleted.",
  "No se pudieron borrar todos los datos. Inténtalo de nuevo.":
      "Could not delete all data. Try again.",
  "Tu perfil en AlDía": "Your AlDía profile",
  "Tu cuenta": "Your account",
  "Número de celular": "Phone number",
  "Cuenta de prueba": "Test account",
  "Sin verificar. Verifica tu número para consultar tus reportes desde tu cuenta.":
      "Unverified. Verify your number to view reports from your account.",
  "Cerrar sesión": "Sign out",
  "Verificar mi número": "Verify my number",
  "Nombre público": "Public name",
  "Al verificar tu número puedes elegir un nombre y autorizar su publicación en reportes nuevos. Tu número siempre es privado.": "When you verify your number, you can choose a name and allow it on new reports. Your number always stays private.",
  "Acerca de AlDía": "About AlDía",
  "Español (Guatemala)": "Spanish (Guatemala)",
  "Versión de AlDía": "AlDía version",
  "Borrar mis datos": "Delete my data",
  "Entra a AlDía": "Sign in to AlDía",
  "Para recibir avisos de tu reporte, verifica tu número.":
      "Verify your number to receive updates about your report.",
  "Ingresa tu número de celular y te enviaremos un código de 6 dígitos. Tu número nunca será público.": "Enter your phone number and we will send a 6-digit code. Your number will never be public.",
  "Tu número no será público. El acceso dura 90 días en este dispositivo. Los avisos se consultan en AlDía; las notificaciones en tu celular aún no están disponibles.": "Your number will stay private. Access lasts 90 days on this device. Check AlDía for notices; phone notifications are not available yet.",
  "Guatemala · 8 dígitos": "Guatemala · 8 digits",
  "Si la solicitud fue aceptada, podrás usar el código de 6 dígitos. Vence en 10 minutos.": "If your request was accepted, you can use the 6-digit code. It expires in 10 minutes.",
  "Código de verificación": "Verification code",
  "Nombre para mostrar (opcional)": "Display name (optional)",
  "Mostrar mi nombre en reportes nuevos": "Show my name on new reports",
  "Solo se publicará si activas esta opción.":
      "It will only be public if you enable this option.",
  "Verificar número": "Verify number",
  "Solicitar código": "Request code",
  "Reenviar código": "Resend code",
  "Cambiar número": "Change number",
  "Entrar con cuenta de prueba": "Use test account",
  "Actualizando reporte": "Refreshing report",
  "No se pudo actualizar el reporte. Se muestran los últimos datos disponibles.":
      "Could not refresh the report. Showing the latest available data.",
  "Descripción": "Description",
  "Tu ciudad, AlDía": "Your city, AlDía",
  "Reporta problemas de tu calle con una foto verificada.":
      "Report street problems with a verified photo.",
  "Reportar un problema": "Report a problem",
  "reportes resueltos": "resolved reports",
  "Reportes resueltos: dato no disponible":
      "Resolved reports: data unavailable",
  "Mapa de reportes cercanos. Abrir Explorar":
      "Nearby report map. Open Explore",
  "Cargando mapa…": "Loading map…",
  "Ver reportes cercanos": "View nearby reports",
  "No se pudieron cargar los reportes cercanos.":
      "Could not load nearby reports.",
  "Reportes de la comunidad": "Community reports",
  "Escribe al menos tres letras de la dirección.":
      "Enter at least three letters of the address.",
  "No encontramos esa dirección. Prueba con calle y municipio o elige el punto en el mapa.": "Address not found. Try a street and municipality or choose a point on the map.",
  "No se pudo buscar la dirección. Puedes elegir el punto en el mapa.":
      "Could not search for the address. You can choose a point on the map.",
  "Buscar dirección": "Search address",
  "Calle y municipio": "Street and municipality",
  "Buscar dirección en el mapa": "Search address on the map",
  "Buscar categoría": "Search categories",
  "No encontramos esa categoría. Prueba con otra palabra.":
      "Category not found. Try another word.",
  "Sin descripción": "No description",
  "Ayuda para reportar": "Reporting help",
  "Tu reporte, paso a paso": "Your report, step by step",
  "Confirma el lugar y elige una categoría. Luego toma una foto en el momento y revisa los datos antes de enviar.": "Confirm the location and choose a category. Then take a new photo and review the details before sending.",
  "Recuperando borrador…": "Restoring draft…",
  "No se pudo recuperar el borrador.": "Could not restore the draft.",
  "Elige el lugar del problema": "Choose the problem location",
  "Precisión del GPS": "GPS accuracy",
  "© OpenStreetMap contributors · búsqueda y mapa":
      "© OpenStreetMap contributors · search and map",
  "Abriendo cámara…": "Opening camera…",
  "Guardando seguimiento…": "Saving follow…",
  "No se pudo guardar el seguimiento. Inténtalo de nuevo.":
      "Could not save the follow. Try again.",
  "No se pudieron cargar los reportes relacionados.":
      "Could not load related reports.",
  "No hay reportes relacionados disponibles.": "No related reports available.",
  "Capas del mapa": "Map layers",
  "Calles": "Streets",
  "Compartir reporte": "Share report",
  "Enlace copiado. Pégalo en WhatsApp o donde quieras compartirlo.":
      "Link copied. Paste it in WhatsApp or wherever you want to share it.",
  "No se pudo compartir el reporte. Inténtalo de nuevo.":
      "Could not share the report. Try again.",
  "Dejar de seguir reporte": "Unfollow report",
  "Primera versión de Aldia.": "First version of Aldia.",
  "Novedades de Aldia": "What's new in Aldia",
  "Entendido": "Got it",
  "Algo salió mal. Reiniciar la app debería solucionarlo.":
      "Something went wrong. Restarting the app should fix it.",
  "Algo salió mal": "Something went wrong",
  "Reiniciar la app debería solucionarlo.": "Restarting the app should fix it.",
  "Ingresa los 8 dígitos de tu número de Guatemala.":
      "Enter the 8 digits of your Guatemala phone number.",
  "No se pudo abrir el almacenamiento seguro. Inténtalo de nuevo.":
      "Could not open secure storage. Try again.",
  "No hay conexión. Revisa tu internet e inténtalo de nuevo.":
      "No connection. Check your internet and try again.",
  "Espera un momento antes de pedir otro código.":
      "Wait a moment before requesting another code.",
  "No se pudo solicitar el código. Inténtalo de nuevo.":
      "Could not request the code. Try again.",
  "Ingresa los 6 dígitos del código.": "Enter the 6-digit code.",
  "El código no es válido o venció. Revísalo o solicita uno nuevo.":
      "The code is invalid or expired. Check it or request a new one.",
  "Demasiados intentos. Espera unos minutos y vuelve a intentarlo.":
      "Too many attempts. Wait a few minutes and try again.",
  "No se pudo verificar el número. Inténtalo de nuevo.":
      "Could not verify the number. Try again.",
  "No se pudo guardar la sesión de forma segura. Inténtalo de nuevo.":
      "Could not save your session securely. Try again.",
  "No se pudo cerrar la sesión en el servidor.":
      "Could not sign out on the server.",
  "Sesión borrada de este dispositivo, pero no se pudo cerrar en el servidor. Vuelve a verificar tu número cuando tengas conexión.": "Session removed from this device, but server sign-out failed. Verify your number again when you reconnect.",
  "Verifica tu número antes de enviar el reporte.":
      "Verify your number before sending the report.",
  "Apariencia": "Appearance",
  "Sistema": "System",
  "Claro": "Light",
  "Oscuro": "Dark",
  "Idioma": "Language",
  "No se pudo guardar la preferencia. Inténtalo de nuevo.":
      "Could not save your preference. Try again.",
  "Desde Inicio puedes reportar un problema, explorar tu ciudad o continuar un borrador. Tu participación ayuda al municipio a conocer lo que pasa en las calles.": "From Home you can report a problem, explore your city or continue a draft. Your participation helps the municipality understand what happens on the streets.",
  "En Inicio, toca «Ver reportes cercanos» para abrir el mapa o la lista de reportes. Filtra por categoría o estado y sigue un problema cercano para evitar reportarlo de nuevo.": "On Home, tap “View nearby reports” to open the map or the list of reports. Filter by category or status and follow a nearby problem to avoid reporting it again.",
  "Usa Reportar para enviar un bache, una banqueta en mal estado o un poste de luz dañado con su ubicación. Toma una foto nueva desde un lugar seguro, con buena luz y el problema visible. No se aceptan fotos de la galería ni de personas. Así ayudas al municipio a localizar el problema.": "Use Report to send a pothole, damaged sidewalk or broken streetlight with its location. Take a new photo from a safe place, with good light and the problem visible. Gallery photos and photos of people are not accepted. This helps the municipality locate the problem.",
  "En Mis reportes puedes continuar borradores, consultar envíos pendientes y seguir el estado de los reportes enviados o que sigues. Dar seguimiento ayuda a conocer los avances en tu ciudad.": "In My reports you can continue drafts, check pending submissions and track reports you submitted or follow. Following reports helps you see progress in your city.",
  "En Avisos aparecen los cambios de estado detectados al actualizar tus reportes en este dispositivo. Abre esta sección y toca «Actualizar avisos» para consultar avances; todavía no hay notificaciones push.": "Notices shows status changes found when refreshing your reports on this device. Open this section and tap “Refresh notices” to check progress; push notifications are not available yet.",
  "En Perfil puedes verificar tu número, consultar la información de tu cuenta y borrar tus datos locales. También puedes volver a esta guía cuando lo necesites para seguir participando.": "In Profile you can verify your number, view your account information and delete your local data. You can also return to this guide whenever you need it to keep participating.",
  "La foto y el punto del reporte son públicos. Entras con tu número de celular, que nunca se publica.": "The photo and report location are public. You sign in with your phone number, which is never published.",
  "Ubicación de la foto": "Photo location",
  "Fecha de la foto": "Photo date",
  "Reporte similar": "Similar report",
  "Categoría de la foto": "Photo category",
  "Calidad de la foto": "Photo quality",
  "Accesibilidad (rampas, bordillos)": "Accessibility (ramps, curbs)",
  "Banqueta en mal estado": "Damaged sidewalk",
  "Bache": "Pothole",
  "Grafiti": "Graffiti",
  "Tragante abierto": "Open drain",
  "Lámpara (poste de luz) dañada": "Broken streetlight",
  "Movilidad": "Mobility",
  "Espacio público": "Public space",
  "Servicios": "Services",
  "En verificación": "Under verification",
  "Guardado. Estamos comprobando tu foto.":
      "Saved. We are checking your photo.",
  "Falta ajustar la foto": "Photo needs adjustment",
  "No pudimos comprobar la foto. Puedes tomar otra y enviarla de nuevo.":
      "We could not verify the photo. You can take another and send it again.",
  "Tu reporte fue aceptado y espera la revisión del municipio.":
      "Your report was accepted and is waiting for municipal review.",
  "En revisión": "Under review",
  "El municipio está revisando el problema.":
      "The municipality is reviewing the problem.",
  "Programado": "Scheduled",
  "La atención del problema ya tiene fecha.":
      "Work on the problem has been scheduled.",
  "En proceso": "In progress",
  "Se está trabajando en el problema.": "Work on the problem is in progress.",
  "Resuelto": "Resolved",
  "El municipio informa que el problema fue atendido.":
      "The municipality says the problem has been addressed.",
  "Cerrado": "Closed",
  "El municipio cerró el reporte. El motivo aparece en el historial.":
      "The municipality closed the report. The reason is in the history.",
  "Corresponde a otra entidad": "Another agency is responsible",
  "Este problema lo atiende otra entidad. El motivo aparece en el historial.":
      "Another agency handles this problem. The reason is in the history.",
  "Ya está reportado": "Already reported",
  "Otro reporte cubre el mismo problema; el seguimiento continúa allí.":
      "Another report covers the same problem; follow updates there.",
  "No disponible": "Unavailable",
  "Este reporte ya no se muestra públicamente.":
      "This report is no longer public.",
  "Tu reporte fue recibido.": "Your report was received.",
  "Abierto": "Open",
};
