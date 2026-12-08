/**
 * Encuesta inicial (Alumno): se muestra después del primer inicio de sesión, antes de entrar a la app.
 * Pregunta la experiencia en el gimnasio y si la rutina la hace solo o supervisado por un entrenador.
 */
import React, { ComponentProps, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { Header, Screen } from '../../components/Screen';
import { Button, Card, Icon, Row, T } from '../../components/ui';
import { space } from '../../theme/tokens';

/** Nombres de íconos válidos (MaterialCommunityIcons), para que TypeScript los verifique. */
type IconName = ComponentProps<typeof Icon>['name'];

/** Una opción de la encuesta: valor guardado, texto, descripción e ícono. */
interface OpcionEncuesta {
  value: string;
  label: string;
  detalle: string;
  icon: IconName;
}

const EXPERIENCIA: OpcionEncuesta[] = [
  { value: 'principiante', label: 'Principiante', detalle: 'Es mi primera vez en un gimnasio', icon: 'sprout' },
  { value: 'experiencia', label: 'Ya hice gimnasio', detalle: 'Entrené alguna vez antes', icon: 'dumbbell' },
  { value: 'profesional', label: 'Entreno profesionalmente', detalle: 'Me dedico al entrenamiento', icon: 'trophy-outline' },
];

const MODO: OpcionEncuesta[] = [
  { value: 'solo', label: 'La hago solo', detalle: 'Sigo la rutina por mi cuenta', icon: 'account-outline' },
  { value: 'supervisado', label: 'Supervisado por un entrenador', detalle: 'Un entrenador me acompaña', icon: 'account-tie-outline' },
];

/** Datos (props) que recibe una opción de la encuesta. */
interface OpcionProps {
  label: string;
  detalle: string;
  icon: IconName;
  activo: boolean;
  onPress: () => void;
}

/** Opción seleccionable en forma de tarjeta. */
function Opcion({ label, detalle, icon, activo, onPress }: OpcionProps) {
  const { colors: c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: activo }} style={{ marginBottom: space.sm }}>
      <Card style={{ borderWidth: 2, borderColor: activo ? c.primary : c.border }}>
        <Row>
          <Icon name={icon} size={26} color={activo ? c.primary : c.textMuted} />
          <View style={{ flex: 1 }}>
            <T v="h3">{label}</T>
            <T v="small" color={c.textMuted}>{detalle}</T>
          </View>
          <Icon name={activo ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={activo ? c.primary : c.textSoft} />
        </Row>
      </Card>
    </Pressable>
  );
}

/** Pantalla de la encuesta inicial. Al guardar, la app se abre sola. */
export default function SurveyScreen() {
  const { user, completarEncuesta } = useAuth();
  const [experiencia, setExperiencia] = useState<string | null>(null);
  const [modo, setModo] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const listo = !!experiencia && !!modo;

  const continuar = async () => {
    setEnviando(true);
    await completarEncuesta({ experiencia, modo });
  };

  return (
    <Screen header={<Header title="Encuesta inicial" subtitle={`Hola${user?.nombre ? ', ' + user.nombre : ''}. Contanos un poco sobre vos`} />}>
      <T v="h3">1. ¿Cuál es tu experiencia en el gimnasio?</T>
      <View style={{ height: space.sm }} />
      {EXPERIENCIA.map((o) => (
        <Opcion key={o.value} label={o.label} detalle={o.detalle} icon={o.icon} activo={experiencia === o.value} onPress={() => setExperiencia(o.value)} />
      ))}

      <View style={{ height: space.lg }} />
      <T v="h3">2. ¿Cómo hacés tus rutinas?</T>
      <View style={{ height: space.sm }} />
      {MODO.map((o) => (
        <Opcion key={o.value} label={o.label} detalle={o.detalle} icon={o.icon} activo={modo === o.value} onPress={() => setModo(o.value)} />
      ))}

      <Button title="Continuar" icon="arrow-right" disabled={!listo} loading={enviando} onPress={continuar} style={{ marginTop: space.lg }} />
    </Screen>
  );
}