/**
 * Pantalla Mi perfil: datos personales, apariencia, doble factor y cambio de contraseña.
 * Cada dato se edita por separado: al lado de cada uno está el botón "Editar".
 */
import React, { useEffect, useState } from 'react';
import { Pressable, Switch, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useFeedback } from '../../context/FeedbackContext';
import { useApi, useAction } from '../../hooks/useApi';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Header, Screen } from '../../components/Screen';
import { Avatar, Badge, Banner, Button, Card, Divider, ErrorState, Icon, Input, Loading, Row, SectionTitle, Segmented, T } from '../../components/ui';
import { space } from '../../theme/tokens';
import { fDate, fullName } from '../../utils/format';

/** Valores del formulario de datos personales, tomados del perfil. */
function formDesde(u: any) {
  return {
    nombre: u.nombre || '',
    apellido: u.apellido || '',
    telefono: u.telefono || '',
    fecha_nacimiento: u.fecha_nacimiento || '',
    altura_cm: u.altura_cm ? String(u.altura_cm) : '',
    peso_kg: u.peso_kg ? String(u.peso_kg) : '',
    objetivo: u.objetivo || '',
  };
}

/**
 * Perfil: el alumno ve solo su información personal; entrenador y administrador además ven
 * su rol. Cada usuario puede modificar determinados datos propios.
 */
export default function ProfileScreen() {
  const { refreshUser, setUser } = useAuth();
  const { colors: c, preference, setPreference } = useTheme();
  const { toast, confirm } = useFeedback();
  const { data: p, setData, error, loading, reload } = useApi('/users/profile');
  const save = useAction();
  const pass = useAction();
  // Dato que se está editando en este momento (null = ninguno)
  const [campo, setCampo] = useState<string | null>(null);
  const [f, setF] = useState<Record<string, any>>({});
  const [pw, setPw] = useState({ actual: '', nueva: '' });

  useEffect(() => {
    if (p) setF(formDesde(p));
  }, [p]);

  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));

  /** Guarda el dato que se editó y vuelve a mostrarlo como texto. */
  const guardarCampo = async () => {
    try {
      const body = {
        ...f,
        telefono: f.telefono || null,
        fecha_nacimiento: f.fecha_nacimiento || null,
        altura_cm: f.altura_cm ? Number(f.altura_cm) : null,
        peso_kg: f.peso_kg ? Number(f.peso_kg) : null,
        objetivo: f.objetivo || null,
      };
      const u = await save.run('/users/update-profile', body);
      setData((d) => ({ ...d, ...u }));
      setUser((x) => ({ ...x, ...u }));
      setCampo(null);
      toast('Dato actualizado');
    } catch {
      /* errores debajo del campo */
    }
  };

  /** Descarta los cambios del dato que se estaba editando. */
  const cancelarCampo = () => {
    setCampo(null);
    if (p) setF(formDesde(p));
  };

  /**
   * Cambia la foto de perfil: el usuario elige una imagen, se recorta cuadrada, se reduce a 768 px
   * y se comprime en JPEG (buena calidad y poco peso). Se guarda como texto (data URI) en el perfil.
   */
  const cambiarFoto = async () => {
    try {
      const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permiso.granted) {
        toast('Necesitamos permiso para ver tus fotos');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
      if (res.canceled || !res.assets?.[0]) return;
      const img = await ImageManipulator.manipulateAsync(res.assets[0].uri, [{ resize: { width: 768 } }], {
        compress: 0.9,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      });
      const u = await save.run('/users/update-profile', { avatar_url: `data:image/jpeg;base64,${img.base64}` });
      setData((d) => ({ ...d, ...u }));
      setUser((x) => ({ ...x, ...u }));
      toast('Foto de perfil actualizada');
    } catch (e: any) {
      toast(e?.message || 'No se pudo cambiar la foto');
    }
  };

  const changePassword = async () => {
    try {
      await pass.run('/users/change-password', pw);
      setPw({ actual: '', nueva: '' });
      toast('Contraseña actualizada');
    } catch {
      /* errores en el formulario */
    }
  };

  const toggle2fa = async (activo) => {
    if (!activo) {
      const yes = await confirm({ title: '¿Desactivar verificación en 2 pasos?', message: 'Tu cuenta quedará protegida solo con la contraseña.', confirmText: 'Desactivar', danger: true });
      if (!yes) return;
    }
    try {
      await save.run('/users/two-factor', { activo });
      setData((d) => ({ ...d, doble_factor: activo }));
      refreshUser().catch(() => {});
      toast(activo ? 'Verificación en 2 pasos activada' : 'Verificación en 2 pasos desactivada', activo ? 'success' : 'info');
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  /** Fila de un dato: en modo lectura muestra el valor y el botón Editar; en edición, el campo. */
  const fila = (k: string, label: string, icon: any, valor: any, input: React.ReactNode, last = false) => (
    <FilaDato
      key={k}
      label={label}
      icon={icon}
      valor={valor}
      last={last}
      editando={campo === k}
      busy={save.busy}
      onEditar={() => setCampo(k)}
      onCancelar={cancelarCampo}
      onGuardar={guardarCampo}
    >
      {input}
    </FilaDato>
  );

  return (
    <Screen header={<Header title="Mi perfil" />}>
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <Card style={{ alignItems: 'center', paddingVertical: space.xl }}>
            <Pressable onPress={cambiarFoto} accessibilityRole="button" accessibilityLabel="Cambiar foto de perfil" style={{ alignItems: 'center' }}>
              <Avatar name={fullName(p)} url={p.avatar_url} size={112} />
              <T v="small" color={c.primary} style={{ marginTop: 6, fontWeight: '700' }}>Cambiar foto</T>
            </Pressable>
            <T v="h1" style={{ marginTop: space.md, textAlign: 'center' }}>{fullName(p)}</T>
            <T v="small" color={c.textMuted}>{p.email}</T>
            {p.rol !== 'Alumno' && (
              <View style={{ marginTop: space.sm }}>
                <Badge label={p.rol} kind={p.rol === 'Administrador' ? 'warning' : 'success'} icon={p.rol === 'Administrador' ? 'shield-crown' : 'whistle'} />
              </View>
            )}
            <Row gap={6} style={{ marginTop: space.sm }}>
              <Icon name={p.email_verificado ? 'check-decagram' : 'alert-decagram'} size={16} color={p.email_verificado ? c.success : c.warning} />
              <T v="small" color={c.textMuted}>{p.email_verificado ? 'Email verificado' : 'Email sin verificar'}</T>
            </Row>
          </Card>

          {p.rol === 'Alumno' && p.membresia && (
            <Card style={{ marginTop: space.md }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View>
                  <T v="caption" color={c.textMuted}>Plan</T>
                  <T v="h3">{p.membresia.plan}</T>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T v="caption" color={c.textMuted}>Vence</T>
                  <T v="h3" color={p.membresia.dias_restantes <= 3 ? c.warning : c.text}>{fDate(p.membresia.fecha_vencimiento)}</T>
                </View>
              </Row>
              {p.entrenador && (
                <>
                  <Divider />
                  <Row>
                    <Icon name="account-tie" size={20} color={c.primary} />
                    <T v="small">Tu entrenador: <T v="small" style={{ fontWeight: '700' }}>{p.entrenador.nombre} {p.entrenador.apellido}</T></T>
                  </Row>
                </>
              )}
            </Card>
          )}

          <SectionTitle title="Datos personales" />
          <T v="small" color={c.textMuted} style={{ marginBottom: space.sm }}>Tocá «Editar» al lado de cada dato para cambiarlo.</T>
          <Card>
            {fila('nombre', 'Nombre', 'account-outline', p.nombre,
              <Input label="Nombre" value={f.nombre} onChangeText={set('nombre')} error={save.fieldErrors.nombre} />)}
            {fila('apellido', 'Apellido', 'account-outline', p.apellido,
              <Input label="Apellido" value={f.apellido} onChangeText={set('apellido')} error={save.fieldErrors.apellido} />)}
            {fila('telefono', 'Teléfono', 'phone-outline', p.telefono,
              <Input label="Teléfono" icon="phone-outline" value={f.telefono} onChangeText={set('telefono')} keyboardType="phone-pad" error={save.fieldErrors.telefono} />)}
            {fila('fecha_nacimiento', 'Nacimiento', 'cake-variant-outline', p.fecha_nacimiento ? fDate(p.fecha_nacimiento) + ' ' + p.fecha_nacimiento.slice(0, 4) : null,
              <Input label="Fecha de nacimiento" icon="cake-variant-outline" value={f.fecha_nacimiento} onChangeText={set('fecha_nacimiento')} placeholder="AAAA-MM-DD" error={save.fieldErrors.fecha_nacimiento} />)}
            {fila('altura_cm', 'Altura', 'human-male-height', p.altura_cm ? `${p.altura_cm} cm` : null,
              <Input label="Altura (cm)" keyboardType="numeric" value={f.altura_cm} onChangeText={set('altura_cm')} error={save.fieldErrors.altura_cm} />)}
            {fila('peso_kg', 'Peso', 'scale-bathroom', p.peso_kg ? `${p.peso_kg} kg` : null,
              <Input label="Peso (kg)" keyboardType="numeric" value={f.peso_kg} onChangeText={set('peso_kg')} error={save.fieldErrors.peso_kg} />)}
            {fila('objetivo', 'Objetivo', 'target', p.objetivo,
              <Input label="Objetivo" icon="target" value={f.objetivo} onChangeText={set('objetivo')} error={save.fieldErrors.objetivo} />, true)}
          </Card>

          <SectionTitle title="Apariencia" />
          <Card>
            <T v="small" color={c.textMuted} style={{ marginBottom: space.md }}>Elegí el modo claro u oscuro, o seguí la configuración del teléfono.</T>
            <Segmented value={preference} onChange={setPreference} options={[{ value: 'system', label: 'Automático' }, { value: 'light', label: '☀️ Claro' }, { value: 'dark', label: '🌙 Oscuro' }]} />
          </Card>

          <SectionTitle title="Seguridad" />
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <T v="h3">Verificación en 2 pasos</T>
                <T v="small" color={c.textMuted}>Al ingresar te pediremos un código enviado a tu email.</T>
              </View>
              <Switch value={!!p.doble_factor} onValueChange={toggle2fa} trackColor={{ true: c.primary, false: c.border }} thumbColor="#fff" />
            </Row>
            <Divider />
            <T v="h3" style={{ marginBottom: space.md }}>{p.tiene_password ? 'Cambiar contraseña' : 'Crear contraseña'}</T>
            {pass.formError && !Object.keys(pass.fieldErrors).length && <Banner message={pass.formError.message} />}
            {p.tiene_password && <Input label="Contraseña actual" secure value={pw.actual} onChangeText={(v) => setPw({ ...pw, actual: v })} error={pass.fieldErrors.actual} />}
            <Input label="Nueva contraseña" secure value={pw.nueva} onChangeText={(v) => setPw({ ...pw, nueva: v })} error={pass.fieldErrors.nueva} hint="Mín. 8 caracteres, con mayúscula, minúscula y número" />
            <Button title="Actualizar contraseña" variant="secondary" icon="lock-reset" onPress={changePassword} loading={pass.busy} disabled={!pw.nueva} />
          </Card>
          <T v="small" color={c.textSoft} style={{ textAlign: 'center', marginTop: space.xl }}>Miembro desde {fDate(p.created_at)} {String(p.created_at).slice(0, 4)}</T>
        </>
      )}
    </Screen>
  );
}

/** Props de una fila de dato editable. */
export interface FilaDatoProps {
  icon: any;
  label: string;
  valor: any;
  last?: boolean;
  editando: boolean;
  busy: boolean;
  onEditar: () => void;
  onCancelar: () => void;
  onGuardar: () => void;
  children: React.ReactNode;
}

/**
 * Fila de un dato del perfil. En modo lectura muestra ícono, nombre, valor y el botón "Editar".
 * En modo edición muestra el campo con los botones Cancelar y Guardar, solo para ese dato.
 */
function FilaDato({ icon, label, valor, last, editando, busy, onEditar, onCancelar, onGuardar, children }: FilaDatoProps) {
  const { colors: c } = useTheme();
  const borde = { borderBottomWidth: last ? 0 : 1, borderBottomColor: c.border };
  if (editando) {
    return (
      <View style={[{ paddingVertical: space.sm }, borde]}>
        {children}
        <Row gap={space.sm} style={{ marginTop: space.sm }}>
          <Button title="Cancelar" variant="outline" style={{ flex: 1 }} onPress={onCancelar} />
          <Button title="Guardar" icon="content-save" style={{ flex: 1 }} loading={busy} onPress={onGuardar} />
        </Row>
      </View>
    );
  }
  return (
    <Row style={[{ paddingVertical: space.sm }, borde]}>
      <Icon name={icon} size={20} color={c.textMuted} />
      <T v="small" color={c.textMuted} style={{ width: 90 }}>{label}</T>
      <T v="body" style={{ flex: 1 }} color={valor ? c.text : c.textSoft}>{valor || 'Sin cargar'}</T>
      <Pressable onPress={onEditar} accessibilityRole="button" accessibilityLabel={`Editar ${label}`} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: space.sm }}>
        <Icon name="pencil-outline" size={16} color={c.primary} />
        <T v="small" color={c.primary} style={{ fontWeight: '700' }}>Editar</T>
      </Pressable>
    </Row>
  );
}