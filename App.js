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

import { useState, useEffect } from "react";

export default function App() {
  const URL_BASE = "https://breedhealthscore.com";
  const URL_IMAGES = "https://dog.ceo/api";

  const [section, setSection] = useState("inicio");
  const [data, setData] = useState(null);
  const [breeds, setBreeds] = useState([]);
  const [dogBreeds, setDogBreeds] = useState(null);
  const [search, setSearch] = useState("");
  const [heroImage, setHeroImage] = useState(null);
  const [gallery, setGallery] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expandedApi, setExpandedApi] = useState(null);

  // Normalizar nomes para comparar as APIs
  const normalize = (name) => {
    return name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "");
  };

  // Carregar dados iniciais
  useEffect(() => {
    getData();
    loadHeroImage();
    loadGallery();
  }, []);

  // Buscar imagem de destaque
  const loadHeroImage = async () => {
    try {
      const response = await fetch(
        URL_IMAGES + "/breeds/image/random"
      );

      const result = await response.json();

      if (result.status === "success") {
        setHeroImage(result.message);
      }
    } catch (error) {
      console.log("Erro ao carregar destaque:", error);
    }
  };

  // Carregar galeria de fotografias
  const loadGallery = async () => {
    try {
      setLoading(true);

      const response = await fetch(
        URL_IMAGES + "/breeds/image/random/12"
      );

      const result = await response.json();

      if (result.status === "success") {
        setGallery(result.message);
      }
    } catch (error) {
      Alert.alert("Erro", "Não foi possível carregar as imagens.");
    } finally {
      setLoading(false);
    }
  };

  // Carregar lista de raças da API principal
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

  // Carregar lista de raças da API de imagens
  const getDogBreeds = async () => {
    if (dogBreeds) return dogBreeds;

    try {
      const response = await fetch(
        URL_IMAGES + "/breeds/list/all"
      );

      const result = await response.json();

      if (result.status === "success") {
        setDogBreeds(result.message);
        return result.message;
      }

      return null;
    } catch (error) {
      console.log("Erro ao carregar raças de imagens:", error);
      return null;
    }
  };

  // Buscar imagem de uma raça específica
  const getBreedImage = async (breedName) => {
    try {
      const imageList = await getDogBreeds();

      if (!imageList) return null;

      let dogPath = null;
      const searchedName = normalize(breedName);

      for (const breed in imageList) {
        if (normalize(breed) === searchedName) {
          dogPath = breed;
          break;
        }

        for (const sub of imageList[breed]) {
          if (normalize(sub + breed) === searchedName) {
            dogPath = breed + "/" + sub;
            break;
          }
        }

        if (dogPath) break;
      }

      if (!dogPath) return null;

      const response = await fetch(
        URL_IMAGES + "/breed/" + dogPath + "/images/random"
      );

      const result = await response.json();

      return result.status === "success"
        ? result.message
        : null;

    } catch (error) {
      console.log("Erro ao buscar imagem:", error);
      return null;
    }
  };

  // Pesquisar uma raça
  const searchBreed = async (breedName = search) => {
    if (!breedName.trim()) {
      Alert.alert("Atenção", "Digite o nome de uma raça.");
      return;
    }

    try {
      setLoading(true);
      setData(null);

      let lista = breeds;

      if (lista.length === 0) {
        const response = await fetch(
          URL_BASE + "/api/breeds.json"
        );

        const result = await response.json();
        lista = result.breeds || [];
        setBreeds(lista);
      }

      const selectedBreed = lista.find((item) =>
        normalize(item.breed).includes(normalize(breedName))
      );

      if (!selectedBreed) {
        Alert.alert("Não encontrado", "Raça não encontrada.");
        return;
      }

      const response = await fetch(
        URL_BASE +
        `/api/v1/breeds/${encodeURIComponent(selectedBreed.slug)}.json`
      );

      if (!response.ok) {
        throw new Error("Erro ao consultar os detalhes da raça.");
      }

      const result = await response.json();
      const breedData = result.breed;

      const image = await getBreedImage(
        breedData.breed || selectedBreed.breed
      );

      setData({
        ...breedData,
        image,
      });

      setSearch(selectedBreed.breed);
      setSection("raças");

    } catch (error) {
      Alert.alert("Erro", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Selecionar raça na lista
  const selectBreed = (breed) => {
    setSearch(breed.breed);
    searchBreed(breed.breed);
  };

  // Limpar pesquisa
  const clearSearch = () => {
    setSearch("");
    setData(null);
  };

  // Navegação entre seções
  const navigate = (page) => {
    setSection(page);
    setData(null);
  };

  // Cartão de navegação
  const MenuCard = ({ icon, title, description, page }) => (
    <TouchableOpacity
      style={styles.menuCard}
      onPress={() => navigate(page)}
    >
      <Text style={styles.menuIcon}>{icon}</Text>
      <Text style={styles.menuTitle}>{title}</Text>
      <Text style={styles.menuDescription}>{description}</Text>
      <Text style={styles.menuLink}>Explorar →</Text>
    </TouchableOpacity>
  );

  // Cartão educativo
  const InfoCard = ({ icon, title, description }) => (
    <View style={styles.infoCard}>
      <Text style={styles.infoIcon}>{icon}</Text>
      <View style={{ flex: 1 }}>
        <Text style={styles.infoTitle}>{title}</Text>
        <Text style={styles.infoDescription}>{description}</Text>
      </View>
    </View>
  );

  return (
    <GluestackUIProvider mode="dark">
      <View style={styles.tela}>

        {/* BARRA SUPERIOR */}
        <View style={styles.topBar}>
          <Text style={styles.logo}>🐾 DogHealth</Text>
          <Text style={styles.topSubtitle}>MUNDO CANINO</Text>
        </View>

        {/* MENU DE NAVEGAÇÃO */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.navigation}
          contentContainerStyle={styles.navigationContent}
        >
          {[
            ["inicio", "⌂ Início"],
            ["galeria", "▧ Galeria"],
            ["raças", "🐕 Raças"],
            ["cuidados", "♡ Cuidados"],
            ["curiosidades", "✦ Curiosidades"],
            ["apis", "</> APIs"],
          ].map(([page, label]) => (
            <TouchableOpacity
              key={page}
              style={[
                styles.navButton,
                section === page && styles.navActive,
              ]}
              onPress={() => navigate(page)}
            >
              <Text
                style={[
                  styles.navText,
                  section === page && styles.navTextActive,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.container}
        >

          {/* INÍCIO */}
          {section === "inicio" && (
            <>
              <View style={styles.hero}>
                <Text style={styles.eyebrow}>
                  DESCUBRA O UNIVERSO CANINO
                </Text>

                <Text style={styles.heroTitle}>
                  Tudo sobre o melhor amigo do ser humano.
                </Text>

                <Text style={styles.heroDescription}>
                  Conheça raças, descubra curiosidades, veja fotografias
                  e aprenda mais sobre a saúde e o bem-estar dos cães.
                </Text>

                {heroImage && (
                  <Image
                    source={{ uri: heroImage }}
                    style={styles.heroImage}
                    resizeMode="cover"
                  />
                )}

                <TouchableOpacity
                  style={styles.mainButton}
                  onPress={() => navigate("raças")}
                >
                  <Text style={styles.buttonText}>
                    Explorar raças →
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.sectionTitle}>
                Explore o DogHealth
              </Text>

              <Text style={styles.sectionDescription}>
                Escolha o que deseja descobrir.
              </Text>

              <View style={styles.menuGrid}>
                <MenuCard
                  icon="📸"
                  title="Galeria"
                  description="Veja fotos de diferentes cães."
                  page="galeria"
                />

                <MenuCard
                  icon="🐕"
                  title="Raças"
                  description="Conheça características e informações."
                  page="raças"
                />

                <MenuCard
                  icon="🩺"
                  title="Saúde e cuidados"
                  description="Aprenda sobre o bem-estar canino."
                  page="cuidados"
                />

                <MenuCard
                  icon="💡"
                  title="Curiosidades"
                  description="Descubra fatos interessantes."
                  page="curiosidades"
                />
              </View>

              <View style={styles.highlightCard}>
                <Text style={styles.highlightTitle}>
                  Um mundo de descobertas!
                </Text>
                <Text style={styles.highlightText}>
                  Cada cão possui características únicas.
                  Explore nosso conteúdo e conheça melhor esses animais.
                </Text>
                <TouchableOpacity
                  onPress={() => navigate("galeria")}
                >
                  <Text style={styles.highlightLink}>
                    Ver fotografias →
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* GALERIA */}
          {section === "galeria" && (
            <>
              <Text style={styles.pageTitle}>Galeria de cães 📸</Text>

              <Text style={styles.sectionDescription}>
                Uma coleção de fotografias de diferentes cães.
                As imagens são carregadas automaticamente.
              </Text>

              <TouchableOpacity
                style={styles.mainButton}
                onPress={loadGallery}
                disabled={loading}
              >
                <Text style={styles.buttonText}>
                  ↻ Carregar novas fotografias
                </Text>
              </TouchableOpacity>

              {loading && (
                <ActivityIndicator
                  size="large"
                  color="#A2B99A"
                  style={{ margin: 20 }}
                />
              )}

              <View style={styles.galleryGrid}>
                {gallery.map((image, index) => (
                  <View key={image + index} style={styles.galleryCard}>
                    <Image
                      source={{ uri: image }}
                      style={styles.galleryImage}
                      resizeMode="cover"
                    />
                    <Text style={styles.galleryCaption}>
                      Amigo de quatro patas 🐾
                    </Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {/* RAÇAS */}
          {section === "raças" && (
            <>
              <Text style={styles.pageTitle}>Explore as raças 🐕</Text>

              <Text style={styles.sectionDescription}>
                Pesquise uma raça e descubra informações sobre
                suas características e saúde.
              </Text>

              <View style={styles.searchCard}>
                <Text style={styles.label}>PESQUISAR RAÇA</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Ex: Golden Retriever"
                  placeholderTextColor="#B8AA98"
                  value={search}
                  onChangeText={setSearch}
                />

                <TouchableOpacity
                  style={styles.mainButton}
                  onPress={() => searchBreed()}
                  disabled={loading}
                >
                  <Text style={styles.buttonText}>
                    🔎 Pesquisar
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={clearSearch}>
                  <Text style={styles.clearText}>Limpar pesquisa</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.sectionTitle}>
                Raças disponíveis
              </Text>

              {breeds
                .filter((item) =>
                  item.breed.toLowerCase().includes(search.toLowerCase())
                )
                .slice(0, 12)
                .map((item, index) => (
                  <TouchableOpacity
                    key={item.slug || index}
                    style={styles.breedItem}
                    onPress={() => selectBreed(item)}
                  >
                    <Text style={styles.breedIcon}>🐶</Text>
                    <Text style={styles.breedName}>{item.breed}</Text>
                    <Text style={styles.arrow}>→</Text>
                  </TouchableOpacity>
                ))}

              {loading && (
                <ActivityIndicator
                  size="large"
                  color="#A2B99A"
                  style={{ margin: 20 }}
                />
              )}

              {data && (
                <View style={styles.resultCard}>
                  <Text style={styles.sectionTitle}>
                    Resultado da consulta
                  </Text>

                  {data.image ? (
                    <Image
                      source={{ uri: data.image }}
                      style={styles.resultImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.noImage}>
                      <Text style={styles.noImageText}>
                        🐶 Imagem não disponível para esta raça.
                      </Text>
                    </View>
                  )}

                  <Text style={styles.resultName}>
                    {data.breed}
                  </Text>

                  <View style={styles.grade}>
                    <Text style={styles.gradeText}>
                      Nota: {data.grade || "--"}
                    </Text>
                  </View>

                  <View style={styles.stats}>
                    <View style={styles.statBox}>
                      <Text style={styles.statLabel}>Pontuação</Text>
                      <Text style={styles.statValue}>
                        {data.health_score ?? "--"}
                      </Text>
                    </View>

                    <View style={styles.statBox}>
                      <Text style={styles.statLabel}>Longevidade</Text>
                      <Text style={styles.statValue}>
                        {data.median_lifespan_years ?? "--"}
                      </Text>
                      <Text style={styles.statLabel}>Anos</Text>
                    </View>
                  </View>

                  <Text style={styles.cardSubtitle}>
                    Informações gerais
                  </Text>

                  {[
                    ["Porte", data.size || "Não informado"],
                    [
                      "Braquicefálico",
                      data.brachycephalic ? "Sim" : "Não",
                    ],
                    ["Condições severas", data.severe_count ?? "--"],
                  ].map(([label, value]) => (
                    <View style={styles.detailRow} key={label}>
                      <Text style={styles.detailLabel}>{label}</Text>
                      <Text style={styles.detailValue}>{value}</Text>
                    </View>
                  ))}

                  <Text style={styles.cardSubtitle}>
                    Componentes da saúde
                  </Text>

                  {[
                    ["Longevidade", data.components?.longevity],
                    ["Conformação", data.components?.conformation],
                    ["Condições", data.components?.burden],
                  ].map(([label, value]) => (
                    <View style={styles.detailRow} key={label}>
                      <Text style={styles.detailLabel}>{label}</Text>
                      <Text style={styles.detailValue}>
                        {value ?? "--"}
                      </Text>
                    </View>
                  ))}

                  <Text style={styles.cardSubtitle}>
                    Condições de saúde
                  </Text>

                  {Array.isArray(data.conditions) &&
                  data.conditions.length > 0 ? (
                    data.conditions.map((condition, index) => (
                      <View style={styles.condition} key={index}>
                        <Text style={styles.detailValue}>
                          • {condition}
                        </Text>
                      </View>
                    ))
                  ) : (
                    <Text style={styles.detailLabel}>
                      Nenhuma condição informada.
                    </Text>
                  )}
                </View>
              )}
            </>
          )}

          {/* CUIDADOS */}
          {section === "cuidados" && (
            <>
              <Text style={styles.pageTitle}>Saúde e cuidados ♡</Text>

              <Text style={styles.sectionDescription}>
                Conhecimento e atenção são importantes para
                proporcionar uma vida saudável aos cães.
              </Text>

              <InfoCard
                icon="🥗"
                title="Alimentação"
                description="Uma alimentação adequada deve considerar idade,
                porte, necessidades e orientação veterinária."
              />

              <InfoCard
                icon="🏃"
                title="Exercícios e atividades"
                description="Passeios e brincadeiras ajudam no bem-estar físico
                e mental. A atividade deve respeitar as necessidades de cada cão."
              />

              <InfoCard
                icon="🧼"
                title="Higiene"
                description="Cuidados com banho, pelagem, dentes, unhas e orelhas
                contribuem para a saúde do animal."
              />

              <InfoCard
                icon="🩺"
                title="Acompanhamento veterinário"
                description="Consultas periódicas, vacinação e prevenção
                ajudam a acompanhar a saúde do cachorro."
              />

              <InfoCard
                icon="❤️"
                title="Carinho e atenção"
                description="Convivência, brincadeiras, segurança e atenção
                também fazem parte dos cuidados."
              />

              <View style={styles.warningCard}>
                <Text style={styles.warningTitle}>
                  Lembre-se!
                </Text>
                <Text style={styles.warningText}>
                  As informações são educativas e não substituem
                  a avaliação de um médico-veterinário.
                </Text>
              </View>
            </>
          )}

          {/* CURIOSIDADES */}
          {section === "curiosidades" && (
            <>
              <Text style={styles.pageTitle}>Você sabia? ✨</Text>

              <Text style={styles.sectionDescription}>
                Algumas curiosidades sobre os nossos amigos caninos.
              </Text>

             <InfoCard
                icon="👃"
                title="O olfato dos cães"
                description="Os cães possuem um olfato muito desenvolvido,
                que os ajuda a identificar diferentes cheiros."
              />

              <InfoCard
                icon="🐾"
                title="Cada focinho é especial"
                description="O padrão do nariz de cada cão possui características
                individuais, assim como nossas impressões digitais."
              />

              <InfoCard
                icon="👂"
                title="Audição sensível"
                description="Os cães conseguem perceber sons em frequências
                mais altas do que os seres humanos."
              />

              <InfoCard
                icon="🐕"
                title="Muitas raças diferentes"
                description="Existem raças de cães com tamanhos, pelagens,
                comportamentos e características muito variadas."
              />

              <InfoCard
                icon="❤️"
                title="Companheiros especiais"
                description="Os cães são animais sociais e podem desenvolver
                fortes vínculos com pessoas e outros animais."
              />
            </>
          )}

          {/* APIS UTILIZADAS */}
          {section === "apis" && (
            <>
              <Text style={styles.pageTitle}>APIs utilizadas {"</>"}</Text>

              <Text style={styles.sectionDescription}>
                Conheça as fontes de dados que fazem o DogHealth funcionar.
                Toque nos botões para visualizar exemplos dos códigos usados
                para consultar informações e imagens dos cachorros.
              </Text>

              {/* BREED HEALTH SCORE - LISTA DE RACAS */}
              <View style={styles.apiCard}>
                <Text style={styles.apiIcon}>{"</>"}</Text>
                <Text style={styles.apiTitle}>Breed Health Score API</Text>
                <Text style={styles.apiDescription}>
                  Fornece a lista de raças e informações relacionadas às
                  características e à saúde dos cães.
                </Text>
                <Text style={styles.apiLabel}>ENDPOINT</Text>
                <Text selectable style={styles.apiEndpoint}>
                  https://breedhealthscore.com/api/breeds.json
                </Text>

                <TouchableOpacity
                  style={styles.apiButton}
                  onPress={() =>
                    setExpandedApi(expandedApi === "breedList" ? null : "breedList")
                  }
                >
                  <Text style={styles.apiButtonText}>
                    {expandedApi === "breedList" ? "Ocultar código ▲" : "Visualizar código ▼"}
                  </Text>
                </TouchableOpacity>

                {expandedApi === "breedList" && (
                  <View style={styles.codeContainer}>
                    <Text style={styles.codeTitle}>Código de consulta:</Text>
                    <Text selectable style={styles.codeText}>
     {`const response = await fetch(
  URL_BASE + "/api/breeds.json"
);

if (!response.ok) {
  throw new Error("Erro ao carregar as raças.");
}

const result = await response.json();
setBreeds(result.breeds || []);`}
                    </Text>
                  </View>
                )}
              </View>


              {/* BREED HEALTH SCORE - DETALHES */}
              <View style={styles.apiCard}>
                <Text style={styles.apiIcon}>{"</>"}</Text>
                <Text style={styles.apiTitle}>Breed Health Score — Detalhes</Text>
                <Text style={styles.apiDescription}>
                  Consulta os dados completos de uma raça selecionada, como
                  pontuação de saúde, longevidade e condições informadas.
                </Text>
                <Text style={styles.apiLabel}>ENDPOINT</Text>
                <Text selectable style={styles.apiEndpoint}>
                  https://breedhealthscore.com/api/v1/breeds/{'{slug}'}.json
                </Text>

             <TouchableOpacity
                  style={styles.apiButton}
                  onPress={() =>
                    setExpandedApi(expandedApi === "breedDetails" ? null : "breedDetails")
                  }
                >
                  <Text style={styles.apiButtonText}>
                    {expandedApi === "breedDetails" ? "Ocultar código ▲" : "Visualizar código ▼"}
                  </Text>
                </TouchableOpacity>

                {expandedApi === "breedDetails" && (
                  <View style={styles.codeContainer}>
                    <Text style={styles.codeTitle}>Código de consulta:</Text>
                    <Text selectable style={styles.codeText}>
{`const response = await fetch(
  URL_BASE +
  "/api/v1/breeds/" +
  encodeURIComponent(selectedBreed.slug) +
  ".json"
);

if (!response.ok) {
  throw new Error("Erro ao consultar os detalhes da raça.");
}

const result = await response.json();
const breedData = result.breed;`}
       </Text>
                  </View>
                )}
              </View>

              {/* DOG CEO - IMAGEM ALEATORIA */}
              <View style={styles.apiCard}>
                <Text style={styles.apiIcon}>{"</>"}</Text>
                <Text style={styles.apiTitle}>Dog CEO API — Imagens</Text>
                <Text style={styles.apiDescription}>
                  Disponibiliza fotografias de cachorros. O site utiliza essa
                  API para mostrar imagens de destaque e fotos relacionadas
                  às raças.
                </Text>
                <Text style={styles.apiLabel}>ENDPOINT</Text>
                <Text selectable style={styles.apiEndpoint}>
                  https://dog.ceo/api/breeds/image/random
                </Text>

                <TouchableOpacity
                  style={styles.apiButton}
                  onPress={() =>
                    setExpandedApi(expandedApi === "dogImage" ? null : "dogImage")
                  }
                >
                  <Text style={styles.apiButtonText}>
                    {expandedApi === "dogImage" ? "Ocultar código ▲" : "Visualizar código ▼"}
                  </Text>
                </TouchableOpacity>

     {expandedApi === "dogImage" && (
                  <View style={styles.codeContainer}>
                    <Text style={styles.codeTitle}>Código de consulta:</Text>
                    <Text selectable style={styles.codeText}>
{`const response = await fetch(
  URL_IMAGES + "/breeds/image/random"
);

const result = await response.json();

if (result.status === "success") {
  setHeroImage(result.message);
}`}
                    </Text>
                  </View>
                )}
              </View>

          {/* DOG CEO - GALERIA */}
              <View style={styles.apiCard}>
                <Text style={styles.apiIcon}>{"</>"}</Text>
                <Text style={styles.apiTitle}>Dog CEO API — Galeria</Text>
                <Text style={styles.apiDescription}>
                  Busca várias fotografias aleatórias para preencher a galeria
                  do site sem precisar armazenar as imagens manualmente.
                </Text>
                <Text style={styles.apiLabel}>ENDPOINT</Text>
                <Text selectable style={styles.apiEndpoint}>
                  https://dog.ceo/api/breeds/image/random/12
                </Text>

                <TouchableOpacity
                  style={styles.apiButton}
                  onPress={() =>
                    setExpandedApi(expandedApi === "dogGallery" ? null : "dogGallery")
                  }
                >
                  <Text style={styles.apiButtonText}>
                    {expandedApi === "dogGallery" ? "Ocultar código ▲" : "Visualizar código ▼"}
                  </Text>
                </TouchableOpacity>

                {expandedApi === "dogGallery" && (
                  <View style={styles.codeContainer}>
                    <Text style={styles.codeTitle}>Código de consulta:</Text>
                    <Text selectable style={styles.codeText}>
       {`const response = await fetch(
  URL_IMAGES + "/breeds/image/random/12"
);

const result = await response.json();

if (result.status === "success") {
  setGallery(result.message);
}`}
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.apiFooter}>
                <Text style={styles.apiFooterTitle}>Como as APIs trabalham juntas</Text>
                <Text style={styles.apiFooterText}>
                  A Breed Health Score fornece os dados e as informações das
                  raças. A Dog CEO fornece as fotografias. Assim, o DogHealth
                  reúne conteúdo informativo e imagens em um só lugar.
                </Text>
              </View>
            </>
          )}

       {/* RODAPÉ */}
          <View style={styles.footer}>
            <Text style={styles.footerLogo}>🐾 DogHealth</Text>
            <Text style={styles.footerText}>
              Um espaço para conhecer e aprender sobre cães.
            </Text>
            <Text style={styles.footerText}>
              Dados: Breed Health Score API
            </Text>
            <Text style={styles.footerText}>
              Imagens: Dog CEO API
            </Text>
            <Text style={styles.footerNotice}>
              Conteúdo educativo. Para orientações de saúde,
              consulte um médico-veterinário.
            </Text>
          </View>

        </ScrollView>
      </View>
    </GluestackUIProvider>
  );
}

// ESTILIZAÇÃO


const styles = StyleSheet.create({
  tela: {
    flex: 1,
    backgroundColor: "#F4EFE6",
  },

  topBar: {
    backgroundColor: "#E5D8C5",
    paddingHorizontal: 18,
    paddingTop: 45,
    paddingBottom: 15,
  },

  logo: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#788B70",
  },

  topSubtitle: {
    color: "#806B58",
    fontSize: 10,
    letterSpacing: 2,
    marginTop: 4,
  },

  navigation: {
    maxHeight: 60,
    backgroundColor: "#E5D8C5",
  },

  navigationContent: {
    paddingHorizontal: 12,
    alignItems: "center",
    gap: 9,
  },

  navButton: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 22,
    backgroundColor: "#F4EFE6",
    minHeight: 44,
    justifyContent: "center",
  },

  navActive: {
    backgroundColor: "#788B70",
  },

  navText: {
    color: "#806B58",
    fontSize: 13,
    fontWeight: "600",
  },

  navTextActive: {
    color: "#FFFFFF",
  },

  content: {
    flex: 1,
  },

  container: {
    paddingHorizontal: 15,
    paddingTop: 18,
    paddingBottom: 35,
  },

  hero: {
    backgroundColor: "#E5D8C5",
    padding: 18,
    borderRadius: 18,
    marginBottom: 25,
  },

  eyebrow: {
    color: "#788B70",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1.5,
  },

  heroTitle: {
    color: "#443C34",
    fontSize: 26,
    fontWeight: "bold",
    marginTop: 12,
    lineHeight: 33,
  },

  heroDescription: {
    color: "#806B58",
    fontSize: 14,
    lineHeight: 22,
    marginTop: 10,
  },

  heroImage: {
    width: "100%",
    height: 210,
    borderRadius: 13,
    marginTop: 18,
  },

  mainButton: {
    backgroundColor: "#788B70",
    padding: 16,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 15,
    minHeight: 48,
  },

  buttonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },

  sectionTitle: {
    color: "#443C34",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 8,
  },

  sectionDescription: {
    color: "#806B58",
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 18,
  },

  menuGrid: {
    flexDirection: "column",
    gap: 13,
  },

  menuCard: {
    width: "100%",
    backgroundColor: "#E5D8C5",
    padding: 18,
    borderRadius: 14,
    minHeight: 145,
  },

  menuIcon: {
    fontSize: 28,
    marginBottom: 10,
  },

  menuTitle: {
    color: "#443C34",
    fontSize: 16,
    fontWeight: "bold",
  },

  menuDescription: {
    color: "#806B58",
    fontSize: 13,
    lineHeight: 19,
    marginTop: 7,
  },

  menuLink: {
    color: "#788B70",
    fontWeight: "bold",
    fontSize: 13,
    marginTop: 12,
  },

  highlightCard: {
    backgroundColor: "#C5AE91",
    padding: 18,
    borderRadius: 14,
    marginTop: 22,
  },

  highlightTitle: {
    color: "#443C34",
    fontSize: 18,
    fontWeight: "bold",
  },

  highlightText: {
    color: "#51483D",
    fontSize: 13,
    lineHeight: 21,
    marginTop: 8,
  },

  highlightLink: {
    color: "#52674C",
    fontWeight: "bold",
    marginTop: 14,
  },

  pageTitle: {
    color: "#443C34",
    fontSize: 25,
    fontWeight: "bold",
    marginBottom: 10,
  },

  galleryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 10,
    marginTop: 18,
  },

  galleryCard: {
    width: "48%",
    backgroundColor: "#E5D8C5",
    padding: 7,
    borderRadius: 12,
    marginBottom: 5,
  },

  galleryImage: {
    width: "100%",
    height: 135,
    borderRadius: 9,
  },

  galleryCaption: {
    color: "#51483D",
    fontSize: 11,
    marginTop: 8,
    marginBottom: 4,
  },

  searchCard: {
    backgroundColor: "#E5D8C5",
    padding: 16,
    borderRadius: 15,
    marginBottom: 22,
  },

  label: {
    color: "#788B70",
    fontSize: 11,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 10,
  },

  input: {
    backgroundColor: "#F4EFE6",
    color: "#443C34",
    borderWidth: 1,
    borderColor: "#C5AE91",
    borderRadius: 10,
    padding: 15,
    fontSize: 15,
    minHeight: 48,
  },

  clearText: {
    color: "#806B58",
    textAlign: "center",
    marginTop: 14,
    fontSize: 13,
    padding: 5,
  },

  breedItem: {
    backgroundColor: "#E5D8C5",
    padding: 16,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    minHeight: 55,
  },

  breedIcon: {
    fontSize: 22,
    marginRight: 12,
  },

  breedName: {
    color: "#443C34",
    flex: 1,
    fontSize: 14,
  },

  arrow: {
    color: "#788B70",
    fontSize: 20,
  },

  resultCard: {
    backgroundColor: "#E5D8C5",
    padding: 15,
    borderRadius: 15,
    marginTop: 22,
  },

  resultImage: {
    width: "100%",
    height: 220,
    borderRadius: 12,
    marginVertical: 14,
  },

  noImage: {
    backgroundColor: "#C5AE91",
    height: 130,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 15,
    padding: 12,
  },

  noImageText: {
    color: "#443C34",
    textAlign: "center",
  },

  resultName: {
    color: "#443C34",
    fontSize: 22,
    fontWeight: "bold",
  },

  grade: {
    alignSelf: "flex-start",
    backgroundColor: "#C5AE91",
    padding: 10,
    borderRadius: 8,
    marginTop: 12,
  },

  gradeText: {
    color: "#52674C",
    fontWeight: "bold",
  },

  stats: {
    flexDirection: "column",
    gap: 10,
    marginVertical: 18,
  },

  statBox: {
    width: "100%",
    backgroundColor: "#F4EFE6",
    padding: 15,
    borderRadius: 10,
  },

  statLabel: {
    color: "#806B58",
    fontSize: 13,
  },

  statValue: {
    color: "#788B70",
    fontSize: 25,
    fontWeight: "bold",
    marginVertical: 5,
  },

  cardSubtitle: {
    color: "#788B70",
    fontWeight: "bold",
    fontSize: 16,
    marginTop: 20,
    marginBottom: 10,
  },

  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#C5AE91",
  },

  detailLabel: {
    color: "#806B58",
    fontSize: 12,
    flex: 1,
  },

  detailValue: {
    color: "#443C34",
    fontSize: 12,
    flex: 1,
    textAlign: "right",
  },

  condition: {
    backgroundColor: "#F4EFE6",
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },

  infoCard: {
    flexDirection: "row",
    backgroundColor: "#E5D8C5",
    padding: 15,
    borderRadius: 13,
    marginBottom: 12,
    gap: 12,
  },

  infoIcon: {
    fontSize: 26,
  },

  infoTitle: {
    color: "#443C34",
    fontWeight: "bold",
    fontSize: 15,
  },

  infoDescription: {
    color: "#806B58",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },

  warningCard: {
    backgroundColor: "#C5AE91",
    padding: 16,
    borderRadius: 12,
    marginTop: 14,
  },

  warningTitle: {
    color: "#52674C",
    fontSize: 15,
    fontWeight: "bold",
  },

  warningText: {
    color: "#443C34",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },

  footer: {
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#C5AE91",
    marginTop: 30,
    paddingTop: 20,
    paddingHorizontal: 10,
  },

  footerLogo: {
    color: "#788B70",
    fontWeight: "bold",
    fontSize: 20,
  },

  footerText: {
    color: "#806B58",
    fontSize: 12,
    textAlign: "center",
    marginTop: 7,
  },

  footerNotice: {
    color: "#9B8D7C",
    fontSize: 11,
    textAlign: "center",
    marginTop: 12,
    lineHeight: 17,
  },

  apiCard: {
    backgroundColor: "#E5D8C5",
    padding: 16,
    borderRadius: 15,
    marginBottom: 15,
  },

  apiIcon: {
    color: "#788B70",
    fontSize: 27,
    fontWeight: "bold",
    marginBottom: 10,
  },

  apiTitle: {
    color: "#443C34",
    fontSize: 17,
    fontWeight: "bold",
    marginBottom: 8,
  },

  apiDescription: {
    color: "#806B58",
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 14,
  },

  apiLabel: {
    color: "#788B70",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 1,
    marginBottom: 7,
  },

  apiEndpoint: {
    color: "#51483D",
    fontSize: 11,
    lineHeight: 18,
    flexShrink: 1,
  },

  apiButton: {
    backgroundColor: "#788B70",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
    minHeight: 48,
  },

  apiButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },

  codeContainer: {
    backgroundColor: "#443C34",
    padding: 12,
    borderRadius: 10,
    marginTop: 13,
  },

  codeTitle: {
    color: "#A8B89A",
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 10,
  },

  codeText: {
    color: "#F4EFE6",
    fontSize: 10,
    lineHeight: 18,
    fontFamily: "monospace",
    flexShrink: 1,
  },

  apiFooter: {
    backgroundColor: "#C5AE91",
    padding: 16,
    borderRadius: 13,
    marginTop: 8,
  },

  apiFooterTitle: {
    color: "#443C34",
    fontSize: 16,
    fontWeight: "bold",
  },

  apiFooterText: {
    color: "#51483D",
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
  },
});
