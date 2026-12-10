/**
 * Pantalla Ejercicios: catálogo con búsqueda, categorías y dificultad.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useApi } from '../../hooks/useApi';
import { Header, Screen, HeaderAction } from '../../components/Screen';
import { Badge, Button, Card, Chip, Empty, ErrorState, Icon, Input, Loading, Row, SectionTitle, T } from '../../components/ui';
import ExerciseArt from '../../components/ExerciseArt';
import { catStyle } from '../../theme/colors';
import { ocultarCategoria } from '../../utils/gimnasio';
import { font, radius, space } from '../../theme/tokens';

/** Datos (props) que recibe CatalogScreen. */
export interface CatalogScreenProps {
  navigation?: any;
  route?: any;
}

const NIVELES = ['Principiante', 'Intermedio', 'Avanzado'];

/** Cantidad de ejercicios que se dibujan por lote (el resto se carga con "Mostrar más"). */
const LOTE = 20;

/**
 * Una fila del catálogo. Está memorizada: al abrir una descripción o escribir en el buscador,
 * solo se vuelven a dibujar las filas que cambian, no toda la lista.
 */
const ExerciseRow = React.memo(function ExerciseRow({ e, abierta, onToggle, navigation }: { e: any; abierta: boolean; onToggle: (id: number) => void; navigation: any }) {
  const { colors: c } = useTheme();
  return (
    <Card padded={false} style={{ marginBottom: space.sm }} onPress={() => navigation.navigate('ExerciseDetail', { id_ejercicio: e.id_ejercicio })}>
      <Row style={{ padding: space.md }}>
        <ExerciseArt url={e.fotografia_url} categoria={e.categoria} size={72} plano />
        <View style={{ flex: 1, gap: 3 }}>
          <T v="h3">{e.nombre}</T>
          {!!e.descripcion && abierta && <T v="small" color={c.textMuted}>{e.descripcion}</T>}
          {!!e.descripcion && (
            <Pressable onPress={() => onToggle(e.id_ejercicio)} hitSlop={8} accessibilityRole="button">
              <T v="small" color={c.primary} style={{ fontFamily: font.bold }}>{abierta ? 'Ver menos' : 'Ver más'}</T>
            </Pressable>
          )}
          <Row gap={6} style={{ flexWrap: 'wrap' }}>
            <Badge label={e.grupo_muscular} kind="muted" />
            <Badge label={e.dificultad} kind={e.dificultad === 'Avanzado' ? 'danger' : e.dificultad === 'Intermedio' ? 'warning' : e.dificultad === 'Para todos' ? 'muted' : 'success'} />
          </Row>
        </View>
      </Row>
    </Card>
  );
});

/** Catálogo de ejercicios organizado en tarjetas por categoría (nombres completos). */
export default function CatalogScreen({ navigation, route }: CatalogScreenProps) {
  const { user } = useAuth();
  const { colors: c } = useTheme();
  const { width } = useWindowDimensions();
  const { data, error, loading, refreshing, refresh, reload } = useApi('/exercises/list');

  const [cat, setCat] = useState<any>(null);
  const [nivel, setNivel] = useState<any>(null);
  const [q, setQ] = useState('');
  // Qué descripciones están expandidas (por id de ejercicio)
  const [abiertas, setAbiertas] = useState<Record<number, boolean>>({});
  const staff = user.rol !== 'Alumno';
  // Cuántos ejercicios se muestran (crece de a LOTE con "Mostrar más")
  const [limite, setLimite] = useState(LOTE);
  useEffect(() => setLimite(LOTE), [cat, nivel, q]);
  const toggleDescripcion = useCallback((id: number) => setAbiertas((a) => ({ ...a, [id]: !a[id] })), []);

  // Ejercicios nuevos: la lista se vuelve a pedir cada 5 segundos mientras la pantalla está abierta,
  // así los alumnos ven los ejercicios que el entrenador o el administrador acaba de crear.
  useFocusEffect(
    useCallback(() => {
      const t = setInterval(() => {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        reload('poll');
      }, 5000);
      return () => clearInterval(t);
    }, [reload])
  );
  const cols = width >= 640 ? 3 : 2;

  const list = useMemo(() => {
    if (!data) return [];
    return data.ejercicios.filter(
      (e) =>
        !ocultarCategoria(e.categoria) &&
        (!cat || e.id_categoria === cat) &&
        (!nivel || e.dificultad === nivel || e.dificultad === 'Para todos') &&
        (!q || e.nombre.toLowerCase().includes(q.toLowerCase()) || e.grupo_muscular.toLowerCase().includes(q.toLowerCase()))
    );
  }, [data, cat, nivel, q]);

  const catName = data?.categorias.find((x) => x.id_categoria === cat)?.nombre_categoria;

  return (
    <Screen
      header={
        <Header
          back={!!route?.params?.back}
          title="Ejercicios"
          subtitle={staff ? 'Catálogo y stock de ejercicios' : 'Explorá el catálogo'}
          right={staff ? <HeaderAction icon="plus" label="Nuevo ejercicio" onPress={() => navigation.navigate('ExerciseForm', { categorias: data?.categorias, grupos: data?.grupos })} /> : null}
        />
      }
      refreshing={refreshing}
      onRefresh={refresh}
    >
      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : (
        <>
          <View style={styles.grid}>
            {data.categorias.filter((k) => !ocultarCategoria(k.nombre_categoria)).map((k) => {
              const st = catStyle(k.nombre_categoria);
              const active = cat === k.id_categoria;
              return (
                <Pressable
                  key={k.id_categoria}
                  onPress={() => setCat(active ? null : k.id_categoria)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={({ pressed }) => [{ width: `${100 / cols}%`, padding: 5, opacity: pressed ? 0.85 : 1 }]}
                >
                  <LinearGradient colors={[st.color, st.color + 'CC']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.catCard, active && { borderColor: c.text, borderWidth: 3 }]}>
                    <View style={styles.catBlob} />
                    <Icon name={st.icon} size={30} color="#fff" />
                    <Text style={styles.catName}>{k.nombre_categoria}</Text>
                    <Text style={styles.catCount}>{k.cantidad} ejercicios</Text>
                    {active && (
                      <View style={styles.catCheck}>
                        <Icon name="check" size={14} color={st.color} />
                      </View>
                    )}
                  </LinearGradient>
                </Pressable>
              );
            })}
          </View>

          <View style={{ marginTop: space.md }}>
            <Input icon="magnify" placeholder="Buscar por nombre o grupo muscular" value={q} onChangeText={setQ} />
          </View>

          <Row gap={space.sm} style={{ flexWrap: 'wrap', marginTop: space.md }}>
            {['Todos', ...NIVELES].map((n) => {
              const activo = n === 'Todos' ? !nivel : nivel === n;
              return (
                <Chip key={n} label={n} active={activo} onPress={() => setNivel(n === 'Todos' || nivel === n ? null : n)} />
              );
            })}
          </Row>

          <SectionTitle title={catName || 'Todos los ejercicios'} action={cat || nivel || q ? 'Limpiar filtros' : null} onAction={() => { setCat(null); setNivel(null); setQ(''); }} />
          {!list.length ? (
            <Empty icon="magnify-close" title="Sin resultados" message="Probá con otro filtro o búsqueda." />
          ) : (
            <>
              {list.slice(0, limite).map((e) => (
                <ExerciseRow key={e.id_ejercicio} e={e} abierta={!!abiertas[e.id_ejercicio]} onToggle={toggleDescripcion} navigation={navigation} />
              ))}
              {list.length > limite && (
                <Button title={`Mostrar más (${list.length - limite} restantes)`} small onPress={() => setLimite((n) => n + LOTE)} style={{ marginTop: space.sm }} />
              )}
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  catCard: { borderRadius: radius.lg, padding: space.lg, minHeight: 118, overflow: 'hidden', justifyContent: 'flex-end', borderWidth: 3, borderColor: 'transparent' },
  catBlob: { position: 'absolute', width: 110, height: 110, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.14)', top: -30, right: -30 },
  catName: { color: '#fff', fontFamily: font.extrabold, fontSize: 15, marginTop: space.sm },
  catCount: { color: 'rgba(255,255,255,0.85)', fontFamily: font.semibold, fontSize: 12 },
  catCheck: { position: 'absolute', top: 10, right: 10, width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
});