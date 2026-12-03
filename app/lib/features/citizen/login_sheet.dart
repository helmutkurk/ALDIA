import '../../core/strings.dart';

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:mask_text_input_formatter/mask_text_input_formatter.dart';

import '../../core/config.dart';
import '../../core/strip_dial_code_formatter.dart';
import '../../core/theme.dart';
import '../../services/citizen_auth_service.dart';
import '../../services/haptics.dart';
import '../../services/identity_services.dart';
import '../../widgets/adaptive_sheet_route.dart';
import '../../widgets/bottom_padding.dart';

Future<bool> showCitizenLogin(BuildContext context, AuthService auth) async =>
    await Navigator.of(context).push<bool>(
      CitizenLoginSheet(auth: auth).asAdaptiveSheetRoute<bool>(
        reduceMotion: MediaQuery.disableAnimationsOf(context),
      ),
    ) ??
    false;

/// Phone/code input is transient and disposed when the sheet closes.
class CitizenLoginSheet extends StatefulWidget {
  const CitizenLoginSheet({
    super.key,
    required this.auth,
    this.standalone = false,
    this.onTestAccount,
  });
  final AuthService auth;

  /// MVP: enters with the local test account (shown only when allowed).
  final Future<void> Function()? onTestAccount;

  /// Full-screen login at app start: no close button, and success is shown by
  /// the app gate reacting to [AuthService] instead of popping a route.
  final bool standalone;
  @override
  State<CitizenLoginSheet> createState() => _CitizenLoginSheetState();
}

class _CitizenLoginSheetState extends State<CitizenLoginSheet> {
  final _phone = TextEditingController();
  final _code = TextEditingController();
  final _alias = TextEditingController();
  // Guatemala: 8 digits in two groups, typed after the fixed +502 prefix.
  final _aliasFocus = FocusNode();
  final _phoneFormatter = MaskTextInputFormatter(
    mask: '#### ####',
    filter: {'#': RegExp(r'[0-9]')},
    type: MaskAutoCompletionType.eager,
  );
  bool _sent = false;
  bool _busy = false;
  bool _aliasPublic = false;
  int _seconds = 0;
  Timer? _timer;
  String? _error;

  @override
  void dispose() {
    _timer?.cancel();
    _phone.dispose();
    _code.dispose();
    _alias.dispose();
    _aliasFocus.dispose();
    super.dispose();
  }

  void _cooldown() {
    _timer?.cancel();
    _seconds = 60;
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted) {
        timer.cancel();
        return;
      }
      setState(() => _seconds--);
      if (_seconds == 0) timer.cancel();
    });
  }

  Future<void> _request() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final phone = normalizeCitizenPhone(_phone.text);
      await widget.auth.requestCode(phone);
      if (!mounted) return;
      setState(() {
        _sent = true;
        _code.clear();
        _cooldown();
      });
      unawaited(HapticsHelper.success());
    } on CitizenAuthException catch (e) {
      unawaited(HapticsHelper.error());
      if (mounted) setState(() => _error = e.message);
    } catch (_) {
      unawaited(HapticsHelper.error());
      if (mounted) {
        setState(
          () => _error = S
              .of(context)
              .text('No se pudo solicitar el código. Inténtalo de nuevo.'),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _verify() async {
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await widget.auth.verifyCode(
        phone: normalizeCitizenPhone(_phone.text),
        code: _code.text.trim(),
        alias: _alias.text,
        aliasPublic: _aliasPublic,
      );
      if (!widget.auth.isSignedIn) {
        throw const CitizenAuthException(
          'No se pudo verificar el número. Inténtalo de nuevo.',
        );
      }
      unawaited(HapticsHelper.success());
      if (mounted && !widget.standalone) Navigator.pop(context, true);
    } on CitizenAuthException catch (e) {
      unawaited(HapticsHelper.error());
      if (mounted) setState(() => _error = e.message);
    } catch (_) {
      unawaited(HapticsHelper.error());
      if (mounted) {
        setState(
          () => _error = S
              .of(context)
              .text('No se pudo verificar el número. Inténtalo de nuevo.'),
        );
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
    padding: EdgeInsets.fromLTRB(
      24,
      24,
      24,
      BottomPadding.of(context, minimum: 24) +
          MediaQuery.viewInsetsOf(context).bottom,
    ),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Semantics(
          header: true,
          child: Text(
            widget.standalone
                ? S.of(context).text('Entra a AlDía')
                : S
                      .of(context)
                      .text(
                        'Para recibir avisos de tu reporte, verifica tu número.',
                      ),
            style: Theme.of(context).textTheme.headlineSmall,
          ),
        ),
        const SizedBox(height: AldiaSpace.l),
        Container(
          padding: const EdgeInsets.all(AldiaSpace.m),
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surfaceContainerLow,
            borderRadius: BorderRadius.circular(AldiaRadius.input),
          ),
          child: Text(
            widget.standalone
                ? S
                      .of(context)
                      .text(
                        'Ingresa tu número de celular y te enviaremos un código de 6 dígitos. Tu número nunca será público.',
                      )
                : S
                      .of(context)
                      .text(
                        'Tu número no será público. El acceso dura 90 días en este dispositivo. Los avisos se consultan en AlDía; las notificaciones en tu celular aún no están disponibles.',
                      ),
            style: Theme.of(context).textTheme.bodyMedium,
          ),
        ),
        const SizedBox(height: AldiaSpace.xl),
        TextField(
          key: const Key('citizen-phone'),
          controller: _phone,
          enabled: !_busy && !_sent,
          keyboardType: TextInputType.phone,
          textInputAction: TextInputAction.done,
          onSubmitted: (_) {
            if (!_busy && !_sent) unawaited(_request());
          },
          autofillHints: const [AutofillHints.telephoneNumberNational],
          inputFormatters: [StripDialCodeFormatter(), _phoneFormatter],
          decoration: InputDecoration(
            labelText: S.of(context).text('Número de celular'),
            prefixText: '+502 ',
            helperText: S.of(context).text('Guatemala · 8 dígitos'),
          ),
        ),
        if (_sent) ...[
          const SizedBox(height: 16),
          Text(
            S
                .of(context)
                .text(
                  'Si la solicitud fue aceptada, podrás usar el código de 6 dígitos. Vence en 10 minutos.',
                ),
          ),
          TextField(
            key: const Key('citizen-code'),
            controller: _code,
            enabled: !_busy,
            keyboardType: TextInputType.number,
            textInputAction: TextInputAction.next,
            onSubmitted: (_) => _aliasFocus.requestFocus(),
            autofillHints: const [AutofillHints.oneTimeCode],
            inputFormatters: [
              FilteringTextInputFormatter.digitsOnly,
              LengthLimitingTextInputFormatter(6),
            ],
            decoration: InputDecoration(
              labelText: S.of(context).text('Código de verificación'),
            ),
          ),
          const SizedBox(height: AldiaSpace.l),
          TextField(
            focusNode: _aliasFocus,
            controller: _alias,
            enabled: !_busy,
            maxLength: 60,
            textInputAction: TextInputAction.done,
            onSubmitted: (_) {
              if (!_busy) unawaited(_verify());
            },
            decoration: InputDecoration(
              labelText: S.of(context).text('Nombre para mostrar (opcional)'),
            ),
          ),
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(
              S.of(context).text('Mostrar mi nombre en reportes nuevos'),
            ),
            subtitle: Text(
              S.of(context).text('Solo se publicará si activas esta opción.'),
            ),
            value: _aliasPublic,
            onChanged: _busy
                ? null
                : (value) {
                    unawaited(HapticsHelper.light());
                    setState(() => _aliasPublic = value);
                  },
          ),
        ],
        if (_error != null)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: AldiaSpace.m),
            child: Semantics(
              liveRegion: true,
              child: Container(
                padding: const EdgeInsets.all(AldiaSpace.m),
                decoration: BoxDecoration(
                  color: Theme.of(context).colorScheme.errorContainer,
                  borderRadius: BorderRadius.circular(AldiaRadius.input),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(
                      Icons.info_outline,
                      size: 20,
                      color: Theme.of(context).colorScheme.onErrorContainer,
                    ),
                    const SizedBox(width: AldiaSpace.s),
                    Expanded(
                      child: Text(
                        S.of(context).text(_error!),
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: Theme.of(context).colorScheme.onErrorContainer,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        const SizedBox(height: 12),
        if (_busy) const LinearProgressIndicator(),
        FilledButton(
          onPressed: _busy ? null : (_sent ? _verify : _request),
          child: Text(
            _sent
                ? S.of(context).text('Verificar número')
                : S.of(context).text('Solicitar código'),
          ),
        ),
        if (_sent) ...[
          TextButton(
            onPressed: _busy || _seconds > 0 ? null : _request,
            child: Text(
              _seconds > 0
                  ? S.of(context).resendIn(_seconds)
                  : S.of(context).text('Reenviar código'),
              style: const TextStyle(
                fontFeatures: [FontFeature.tabularFigures()],
              ),
            ),
          ),
          TextButton(
            onPressed: _busy
                ? null
                : () {
                    _timer?.cancel();
                    setState(() {
                      _sent = false;
                      _error = null;
                      _code.clear();
                    });
                  },
            child: Text(S.of(context).text('Cambiar número')),
          ),
        ],
        if (widget.onTestAccount != null && AppConfig.allowTestAccount) ...[
          const SizedBox(height: AldiaSpace.s),
          OutlinedButton(
            onPressed: _busy ? null : widget.onTestAccount,
            child: Text(S.of(context).text('Entrar con cuenta de prueba')),
          ),
        ],
        if (!widget.standalone)
          TextButton(
            onPressed: _busy ? null : () => Navigator.pop(context, false),
            child: Text(S.of(context).text('Cerrar')),
          ),
      ],
    ),
  );
}

/// Shown at app start when the deployment requires a citizen account.
class CitizenLoginScreen extends StatelessWidget {
  const CitizenLoginScreen({super.key, required this.auth, this.onTestAccount});
  final AuthService auth;
  final Future<void> Function()? onTestAccount;

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      bottom: false,
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: CitizenLoginSheet(
            auth: auth,
            standalone: true,
            onTestAccount: onTestAccount,
          ),
        ),
      ),
    ),
  );
}
