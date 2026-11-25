
import {
  Alert,
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  ActivityIndicator,
  TouchableOpacity,
  Image,
} from "react-native";

import { GluestackUIProvider } from "./components/ui/gluestack-ui-provider";
import "@/global.css";

import { useState } from "react";

export default function App() {

  const URL_BASE = "https://breedhealthscore.com";
  const URL_IMAGES = "https://dog.ceo/api";

  const [data, setData] = useState(null);
  const [breeds, setBreeds] = useState([]);
  const [dogBreeds, setDogBreeds] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);

  // Normalizar nomes para comparar as duas APIs
  const normalize = (name) => {
    return name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  };

  // Carregar a lista de raças
  const getData = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        URL_BASE + "/api/breeds.json"
      );

      if (!response.ok) {
        throw new Error("Erro ao carregar as raças.");
      }

      const result = await response.json();

      setBreeds(result.breeds || []);

    } catch (error) {
      Alert.alert("Erro", error.message);

    } finally {
      setLoading(false);
    }
  };

  // Buscar imagem correspondente à raça
  const getBreedImage = async (breedName) => {
    try {

      let imageList = dogBreeds;

      // Consultar a lista de raças da API de imagens
      if (!imageList) {

        const response = await fetch(
          URL_IMAGES + "/breeds/list/all"
        );

        if (!response.ok) {
          return null;
        }

        const result = await response.json();

        imageList = result.message;

        setDogBreeds(imageList);
      }

      // Procurar a raça e suas sub-raças
      let dogPath = null;
      const searchedName = normalize(breedName);

      for (const breed in imageList) {

        if (normalize(breed) === searchedName) {
          dogPath = breed;
          break;
        }

        const subBreeds = imageList[breed];

        for (const sub of subBreeds) {

          const completeName = sub + breed;

          if (normalize(completeName) === searchedName) {
            dogPath = breed + "/" + sub;
            break;
          }
        }

        if (dogPath) break;
      }

      // Não utilizar imagem de outra raça
      if (!dogPath) {
        return null;
      }

      // Buscar fotografia da raça encontrada
      const imageResponse = await fetch(
        URL_IMAGES + "/breed/" + dogPath + "/images/random"
      );

      if (!imageResponse.ok) {
        return null;
      }

      const imageResult = await imageResponse.json();

      return imageResult.status === "success"
        ? imageResult.message
        : null;

    } catch (error) {
      console.log("Erro ao buscar imagem:", error);
      return null;
    }
  };

  // Pesquisar uma raça específica
  const searchBreed = async () => {

    if (!search.trim()) {
      Alert.alert("Atenção", "Digite o nome de uma raça.");
      return;
    }

    try {
      setLoading(true);
      setData(null);

      // Carregar lista caso ainda não exista
      let lista = breeds;

      if (lista.length === 0) {

        const responseLista = await fetch(
          URL_BASE + "/api/breeds.json"
        );

        if (!responseLista.ok) {
          throw new Error("Erro ao buscar a lista de raças.");
        }

        const resultLista = await responseLista.json();

        lista = resultLista.breeds || [];

        setBreeds(lista);
      }

      // Encontrar raça digitada
      const selectedBreed = lista.find((item) =>
        item.breed.toLowerCase().includes(
          search.trim().toLowerCase()
        )
      );

      if (!selectedBreed) {
        Alert.alert(
          "Não encontrado",
          "Nenhuma raça encontrada. Verifique o nome."
        );
        return;
      }

      // Consultar detalhes na API principal
      const response = await fetch(
        URL_BASE +
        `/api/v1/breeds/${encodeURIComponent(selectedBreed.slug)}.json`
      );

      if (!response.ok) {
        throw new Error("Erro ao consultar os detalhes da raça.");
      }

      const result = await response.json();

      const breedData = result.breed;

      // Consultar imagem na segunda API
      const image = await getBreedImage(
        breedData.breed || selectedBreed.breed
      );

      // Juntar informações das duas APIs
      setData({
        ...breedData,
        image: image,
      });

    } catch (error) {
      Alert.alert("Erro", error.message);

    } finally {
      setLoading(false);
    }
  };

  // Limpar pesquisa
  const clearData = () => {
    setData(null);
    setSearch("");
  };

  // Selecionar raça da lista
  const selectBreed = (breed) => {
    setSearch(breed.breed);
    setData(null);
  };

  return (

    <GluestackUIProvider mode="dark">

      <ScrollView
        style={styles.tela}
        contentContainerStyle={styles.container}
      >

        {/* CABEÇALHO */}

        <View style={styles.header}>

          <Text style={styles.logo}>
            🐾 DogHealth
          </Text>

          <Text style={styles.headerDescricao}>
            PAINEL DE SAÚDE CANINA
          </Text>

          <Text style={styles.titulo}>
            Explore as raças
          </Text>

          <Text style={styles.subtitulo}>
            Consulte informações sobre saúde e longevidade dos cães.
          </Text>

        </View>

        {/* PESQUISA */}

        <View style={styles.pesquisaCard}>

          <Text style={styles.label}>
            PESQUISAR RAÇA
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Ex: Golden Retriever"
            placeholderTextColor="#82919F"
            value={search}
            onChangeText={setSearch}
          />

          <View style={styles.botoes}>

            <TouchableOpacity
              style={styles.botaoPrincipal}
              onPress={searchBreed}
              disabled={loading}
            >
              <Text style={styles.textoBotao}>
                🔎 Consultar raça
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.botaoSecundario}
              onPress={clearData}
            >
              <Text style={styles.textoBotao}>
                Limpar
              </Text>
            </TouchableOpacity>

          </View>

        </View>

        {/* CARREGAMENTO */}

        {loading && (
          <ActivityIndicator
            size="large"
            color="#36D399"
            style={{ margin: 20 }}
          />
        )}

        {/* LISTA DE RAÇAS */}

        <View style={styles.listaArea}>

          <Text style={styles.secaoTitulo}>
            Raças disponíveis
          </Text>

          <Text style={styles.secaoDescricao}>
            Selecione uma raça para preencher a pesquisa.
          </Text>

          {breeds.length === 0 ? (

            <TouchableOpacity
              style={styles.botaoLista}
              onPress={getData}
              disabled={loading}
            >
              <Text style={styles.textoBotao}>
                Carregar raças disponíveis
              </Text>
            </TouchableOpacity>

          ) : (

            <View style={styles.listaRacas}>

              {breeds
                .filter((item) =>
                  item.breed.toLowerCase().includes(
                    search.toLowerCase()
                  )
                )
                .slice(0, 8)
                .map((item, index) => (

                  <TouchableOpacity
                    key={item.slug || index}
                    style={styles.itemRaca}
                    onPress={() => selectBreed(item)}
                  >

                    <Text style={styles.iconeCachorro}>
                      🐕
                    </Text>

                    <Text style={styles.nomeRaca}>
                      {item.breed}
                    </Text>

                    <Text style={styles.seta}>
                      →
                    </Text>

                  </TouchableOpacity>

                ))}

            </View>

          )}

        </View>

        {/* RESULTADO */}

        {data && (

          <View style={styles.resultado}>

            <Text style={styles.secaoTitulo}>
              Resultado da consulta
            </Text>

            <View style={styles.cardResultado}>

              {/* IMAGEM DA RAÇA */}

              {data.image ? (

                <Image
                  source={{ uri: data.image }}
                  style={styles.imagem}
                  resizeMode="cover"
                />

              ) : (

                <View style={styles.semImagem}>
                  <Text style={styles.semImagemTexto}>
                    🐶 Imagem não disponível para esta raça
                  </Text>
                </View>

              )}

              <Text style={styles.nomeResultado}>
                🐶 {data.breed}
              </Text>

              <View style={styles.notaContainer}>
                <Text style={styles.nota}>
                  Nota {data.grade || "--"}
                </Text>
              </View>

              {/* INDICADORES */}

              <View style={styles.indicadores}>

                <View style={styles.indicador}>
                  <Text style={styles.indicadorLabel}>
                    Pontuação
                  </Text>

                  <Text style={styles.indicadorValor}>
                    {data.health_score ?? "--"}
                  </Text>
                </View>

                <View style={styles.indicador}>
                  <Text style={styles.indicadorLabel}>
                    Longevidade
                  </Text>

                  <Text style={styles.indicadorValor}>
                    {data.median_lifespan_years ?? "--"}
                  </Text>

                  <Text style={styles.indicadorLabel}>
                    Anos
                  </Text>
                </View>

              </View>

              {/* INFORMAÇÕES GERAIS */}

              <Text style={styles.subtituloCard}>
                Informações gerais
              </Text>

              <View style={styles.informacao}>
                <Text style={styles.informacaoLabel}>
                  Porte
                </Text>

                <Text style={styles.informacaoValor}>
                  {data.size || "Não informado"}
                </Text>
              </View>

              <View style={styles.informacao}>
                <Text style={styles.informacaoLabel}>
                  Braquicefálico
                </Text>

                <Text style={styles.informacaoValor}>
                  {data.brachycephalic ? "Sim" : "Não"}
                </Text>
              </View>

              <View style={styles.informacao}>
                <Text style={styles.informacaoLabel}>
                  Condições severas
                </Text>

                <Text style={styles.informacaoValor}>
                  {data.severe_count ?? "--"}
                </Text>
              </View>

              {/* COMPONENTES */}

              <Text style={styles.subtituloCard}>
                Componentes da saúde
              </Text>

              <View style={styles.informacao}>
                <Text style={styles.informacaoLabel}>
                  Longevidade
                </Text>

                <Text style={styles.informacaoValor}>
                  {data.components?.longevity ?? "--"}
                </Text>
              </View>

              <View style={styles.informacao}>
                <Text style={styles.informacaoLabel}>
                  Conformação
                </Text>

                <Text style={styles.informacaoValor}>
                  {data.components?.conformation ?? "--"}
                </Text>
              </View>

              <View style={styles.informacao}>
                <Text style={styles.informacaoLabel}>
                  Condições
                </Text>

                <Text style={styles.informacaoValor}>
                  {data.components?.burden ?? "--"}
                </Text>
              </View>

              {/* CONDIÇÕES DE SAÚDE */}

              <Text style={styles.subtituloCard}>
                Condições de saúde
              </Text>

              {Array.isArray(data.conditions) &&
              data.conditions.length > 0 ? (

                data.conditions.map((condition, index) => (

                  <View
                    key={index}
                    style={styles.condicao}
                  >

                    <Text style={styles.condicaoTexto}>
                      • {condition}
                    </Text>

                  </View>

                ))

              ) : (

                <Text style={styles.informacaoLabel}>
                  Nenhuma condição informada.
                </Text>

              )}

            </View>

          </View>

        )}

        {/* RODAPÉ */}

        <View style={styles.footer}>

          <Text style={styles.footerTitulo}>
            DogHealth 🐾
          </Text>

          <Text style={styles.footerTexto}>
            Dados: Breed Health Score API
          </Text>

          <Text style={styles.footerTexto}>
            Imagens: Dog CEO API
          </Text>

          <Text style={styles.footerTexto}>
            Licença CC-BY 4.0 para os dados da API principal.
          </Text>

          <Text style={styles.footerAviso}>
            Informações educativas. Consulte sempre um médico veterinário.
          </Text>

        </View>

      </ScrollView>

    </GluestackUIProvider>
  );
}

// ESTILIZÃo
const styles = StyleSheet.create({

  tela: {
    flex: 1,
    backgroundColor: "#25231F",
  },

  container: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 40,
  },

  header: {
    backgroundColor: "#332E28",
    marginBottom: 25,
    padding: 20,
    borderRadius: 15,
  },

  logo: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#F4EDE2",
  },

  headerDescricao: {
    color: "#B8AA98",
    fontSize: 10,
    letterSpacing: 2,
    marginTop: 5,
  },

  titulo: {
    color: "#F4EDE2",
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 30,
  },

  subtitulo: {
    color: "#C8BDAF",
    fontSize: 14,
    marginTop: 8,
    lineHeight: 21,
  },

  pesquisaCard: {
    backgroundColor: "#403A32",
    padding: 18,
    borderRadius: 15,
    marginBottom: 30,
  },

  label: {
    color: "#E9E1D5",
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 12,
    letterSpacing: 1,
  },

  input: {
    backgroundColor: "#332E28",
    color: "#F4EDE2",
    borderWidth: 1,
    borderColor: "#71675A",
    borderRadius: 9,
    padding: 14,
    fontSize: 14,
  },

  botoes: {
    gap: 10,
    marginTop: 15,
  },

  botaoPrincipal: {
    backgroundColor: "#789477",
    padding: 14,
    borderRadius: 9,
    alignItems: "center",
  },

  botaoSecundario: {
    backgroundColor: "#51483D",
    padding: 13,
    borderRadius: 9,
    alignItems: "center",
  },

  textoBotao: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },

  listaArea: {
    marginBottom: 25,
  },

  secaoTitulo: {
    color: "#E9E1D5",
    fontSize: 19,
    fontWeight: "bold",
  },

  secaoDescricao: {
    color: "#B8AA98",
    fontSize: 12,
    marginTop: 6,
    marginBottom: 15,
  },

  botaoLista: {
    backgroundColor: "#789477",
    padding: 15,
    borderRadius: 9,
    alignItems: "center",
  },

  listaRacas: {
    gap: 9,
  },

  itemRaca: {
    backgroundColor: "#403A32",
    padding: 14,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
  },

  iconeCachorro: {
    fontSize: 20,
    marginRight: 12,
  },

  nomeRaca: {
    color: "#E9E1D5",
    fontSize: 14,
    flex: 1,
  },

  seta: {
    color: "#A2B99A",
    fontSize: 20,
  },

  resultado: {
    marginTop: 10,
  },

  cardResultado: {
    backgroundColor: "#403A32",
    borderRadius: 15,
    padding: 18,
    marginTop: 15,
  },

  imagem: {
    width: "100%",
    height: 220,
    borderRadius: 12,
    marginBottom: 18,
  },

  semImagem: {
    height: 130,
    backgroundColor: "#51483D",
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
    padding: 12,
  },

  semImagemTexto: {
    color: "#E9E1D5",
    textAlign: "center",
  },

  nomeResultado: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#F4EDE2",
  },

  notaContainer: {
    alignSelf: "flex-start",
    backgroundColor: "#51483D",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    marginTop: 12,
  },

  nota: {
    color: "#A2B99A",
    fontWeight: "bold",
  },

  indicadores: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
    marginBottom: 20,
  },

  indicador: {
    flex: 1,
    backgroundColor: "#332E28",
    padding: 15,
    borderRadius: 10,
  },

  indicadorLabel: {
    color: "#B8AA98",
    fontSize: 12,
  },

  indicadorValor: {
    color: "#A2B99A",
    fontSize: 27,
    fontWeight: "bold",
    marginTop: 7,
  },

  subtituloCard: {
    color: "#E9E1D5",
    fontWeight: "bold",
    fontSize: 15,
    marginTop: 22,
    marginBottom: 12,
  },

  informacao: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#51483D",
  },

  informacaoLabel: {
    color: "#B8AA98",
    fontSize: 13,
    flex: 1,
  },

  informacaoValor: {
    color: "#E9E1D5",
    fontSize: 13,
    fontWeight: "bold",
    textAlign: "right",
    flex: 1,
  },

  condicao: {
    backgroundColor: "#332E28",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },

  condicaoTexto: {
    color: "#E9E1D5",
    fontSize: 13,
  },

  footer: {
    marginTop: 40,
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#51483D",
    paddingTop: 22,
  },

  footerTitulo: {
    color: "#E9E1D5",
    fontWeight: "bold",
    fontSize: 18,
  },

  footerTexto: {
    color: "#B8AA98",
    fontSize: 11,
    marginTop: 7,
    textAlign: "center",
  },

  footerAviso: {
    color: "#B8AA98",
    fontSize: 10,
    marginTop: 12,
    textAlign: "center",
  },

});