import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router"; // <-- NOVO
import { useCallback, useState } from "react"; // <-- NOVO
import {
  ActivityIndicator,
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { PieChart } from "react-native-chart-kit";
import { obterTotais } from "../_services/lancamentos";

const screenWidth = Dimensions.get("window").width;

const MESES = [
  { valor: 1, nome: "Janeiro" },
  { valor: 2, nome: "Fevereiro" },
  { valor: 3, nome: "Março" },
  { valor: 4, nome: "Abril" },
  { valor: 5, nome: "Maio" },
  { valor: 6, nome: "Junho" },
  { valor: 7, nome: "Julho" },
  { valor: 8, nome: "Agosto" },
  { valor: 9, nome: "Setembro" },
  { valor: 10, nome: "Outubro" },
  { valor: 11, nome: "Novembro" },
  { valor: 12, nome: "Dezembro" },
];

export default function Home() {
  const [totais, setTotais] = useState({
    totalCreditos: 0,
    totalDebitos: 0,
    saldo: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showFiltroModal, setShowFiltroModal] = useState(false);
  
  // Filtros - null significa "Todos"
  const [mesSelecionado, setMesSelecionado] = useState(null);
  const [anoSelecionado, setAnoSelecionado] = useState(null);

  // Gerar anos disponíveis (últimos 5 anos)
  const anosDisponiveis = [];
  const anoAtual = new Date().getFullYear();
  for (let i = 0; i < 5; i++) {
    anosDisponiveis.push(anoAtual - i);
  }

  async function carregarDados() {
    setLoading(true);
    try {
      const dados = await obterTotais(mesSelecionado, anoSelecionado);
      setTotais(dados);
    } catch (error) {
      console.error("Erro ao carregar totais:", error);
    } finally {
      setLoading(false);
    }
  }

  // Substituído o useEffect pelo useFocusEffect para recarregar sempre que a tela for focada
  useFocusEffect(
    useCallback(() => {
      carregarDados();
    }, [mesSelecionado, anoSelecionado])
  );

  const textoFiltro = () => {
    if (mesSelecionado === null || anoSelecionado === null) {
      return "Todos os períodos";
    }
    const mesNome = MESES.find((m) => m.valor === mesSelecionado)?.nome || "";
    return `${mesNome}/${anoSelecionado}`;
  };

  // Dados para o gráfico donut
  const dadosGrafico =
    totais.totalCreditos === 0 && totais.totalDebitos === 0
      ? [
          {
            name: "Sem dados",
            valor: 1,
            color: "#e0e0e0",
            legendFontColor: "#7F7F7F",
            legendFontSize: 14,
          },
        ]
      : [
          {
            name: "Entradas",
            valor: totais.totalCreditos,
            color: "#10b981",
            legendFontColor: "#10b981",
            legendFontSize: 14,
          },
          {
            name: "Saídas",
            valor: totais.totalDebitos,
            color: "#ef4444",
            legendFontColor: "#ef4444",
            legendFontSize: 14,
          },
        ];

  const chartConfig = {
    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Dashboard Financeiro</Text>
        
        {/* Filtro de período */}
        <Pressable
          style={styles.filtroBtn}
          onPress={() => setShowFiltroModal(true)}
        >
          <Ionicons name="filter" size={18} color="#0a84ff" />
          <Text style={styles.filtroBtnText}>{textoFiltro()}</Text>
          <Ionicons name="chevron-down" size={18} color="#0a84ff" />
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator size="large" style={{ marginTop: 50 }} />
      ) : (
        <>
          {/* Card de Saldo */}
          <View
            style={[
              styles.saldoCard,
              totais.saldo >= 0 ? styles.saldoPositivo : styles.saldoNegativo,
            ]}
          >
            <Text style={styles.saldoLabel}>Saldo Atual</Text>
            <Text style={styles.saldoValor}>
              R$ {totais.saldo.toFixed(2).replace(".", ",")}
            </Text>
            <Text style={styles.saldoSubtitle}>
              {totais.saldo >= 0 ? "Positivo" : "Negativo"}
            </Text>
          </View>

          {/* Cards de Entradas e Saídas */}
          <View style={styles.cardsRow}>
            <View style={[styles.miniCard, styles.creditoCard]}>
              <View style={styles.miniCardHeader}>
                <Ionicons name="arrow-down-circle" size={24} color="#10b981" />
                <Text style={styles.miniCardLabel}>Entradas</Text>
              </View>
              <Text style={[styles.miniCardValor, { color: "#10b981" }]}>
                R$ {totais.totalCreditos.toFixed(2).replace(".", ",")}
              </Text>
            </View>

            <View style={[styles.miniCard, styles.debitoCard]}>
              <View style={styles.miniCardHeader}>
                <Ionicons name="arrow-up-circle" size={24} color="#ef4444" />
                <Text style={styles.miniCardLabel}>Saídas</Text>
              </View>
              <Text style={[styles.miniCardValor, { color: "#ef4444" }]}>
                R$ {totais.totalDebitos.toFixed(2).replace(".", ",")}
              </Text>
            </View>
          </View>

          {/* Gráfico Donut */}
          <View style={styles.graficoCard}>
            <Text style={styles.graficoTitle}>Distribuição</Text>
            <PieChart
              data={dadosGrafico}
              width={screenWidth - 32}
              height={220}
              chartConfig={chartConfig}
              accessor="valor"
              backgroundColor="transparent"
              paddingLeft="15"
              center={[10, 0]}
              absolute
              hasLegend={true}
            />
          </View>
        </>
      )}

      {/* Modal de Filtros */}
      <Modal
        visible={showFiltroModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFiltroModal(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPressOut={() => setShowFiltroModal(false)}
        >
          <View style={styles.modalCard} onStartShouldSetResponder={() => true}>
            <Text style={styles.modalTitle}>Filtrar por período</Text>

            {/* Opção: Todos */}
            <Pressable
              style={styles.option}
              onPress={() => {
                setMesSelecionado(null);
                setAnoSelecionado(null);
                setShowFiltroModal(false);
              }}
            >
              <Text style={styles.optionText}>Todos os períodos</Text>
              {mesSelecionado === null && (
                <Ionicons name="checkmark" size={20} color="#0a84ff" />
              )}
            </Pressable>

            <View style={styles.divider} />
            <Text style={styles.sectionLabel}>Selecionar mês e ano</Text>

            {/* Seletor de Ano */}
            <View style={styles.row}>
              <Text style={styles.label}>Ano:</Text>
              <View style={styles.chipContainer}>
                {anosDisponiveis.map((ano) => (
                  <Pressable
                    key={ano}
                    style={[
                      styles.chip,
                      anoSelecionado === ano && styles.chipActive,
                    ]}
                    onPress={() => {
                      setAnoSelecionado(ano);
                      if (mesSelecionado === null) {
                        setMesSelecionado(new Date().getMonth() + 1);
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        anoSelecionado === ano && styles.chipTextActive,
                      ]}
                    >
                      {ano}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Seletor de Mês */}
            {anoSelecionado !== null && (
              <View style={styles.row}>
                <Text style={styles.label}>Mês:</Text>
                <View style={styles.chipContainer}>
                  {MESES.map((mes) => (
                    <Pressable
                      key={mes.valor}
                      style={[
                        styles.chip,
                        mesSelecionado === mes.valor && styles.chipActive,
                      ]}
                      onPress={() => {
                        setMesSelecionado(mes.valor);
                        setShowFiltroModal(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          mesSelecionado === mes.valor && styles.chipTextActive,
                        ]}
                      >
                        {mes.nome.substring(0, 3)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    padding: 16,
    paddingTop: 50,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 12,
  },
  filtroBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: "#e7f0ff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#0a84ff",
    alignSelf: "flex-start",
  },
  filtroBtnText: {
    color: "#0a84ff",
    fontWeight: "600",
    fontSize: 14,
  },
  saldoCard: {
    margin: 16,
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  saldoPositivo: {
    backgroundColor: "#d1fae5",
    borderColor: "#10b981",
    borderWidth: 1,
  },
  saldoNegativo: {
    backgroundColor: "#fee2e2",
    borderColor: "#ef4444",
    borderWidth: 1,
  },
  saldoLabel: {
    fontSize: 16,
    fontWeight: "500",
    opacity: 0.8,
  },
  saldoValor: {
    fontSize: 36,
    fontWeight: "700",
    marginTop: 4,
  },
  saldoSubtitle: {
    fontSize: 14,
    fontWeight: "500",
    marginTop: 8,
  },
  cardsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 16,
  },
  miniCard: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  miniCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  miniCardLabel: {
    fontSize: 14,
    fontWeight: "500",
    opacity: 0.7,
  },
  miniCardValor: {
    fontSize: 20,
    fontWeight: "700",
  },
  graficoCard: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginBottom: 20,
  },
  graficoTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 10,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 16,
  },
  option: {
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  optionText: {
    fontSize: 16,
  },
  divider: {
    height: 1,
    backgroundColor: "#eee",
    marginVertical: 10,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: "600",
    opacity: 0.7,
    marginTop: 10,
    marginBottom: 8,
  },
  row: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: "500",
    marginBottom: 8,
  },
  chipContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#ddd",
    backgroundColor: "#f9f9f9",
  },
  chipActive: {
    borderColor: "#0a84ff",
    backgroundColor: "#e7f0ff",
  },
  chipText: {
    fontWeight: "500",
    color: "#333",
  },
  chipTextActive: {
    color: "#0a84ff",
    fontWeight: "700",
  },
});
