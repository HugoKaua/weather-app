# Clima Agora 🌤️

Aplicativo web de clima com visual moderno, fundo animado que muda de acordo com as condições (sol, nuvens, chuva, neve, céu estrelado à noite), busca por cidade com autocomplete e previsão de 5 dias. Feito em HTML, CSS e JavaScript puro — sem frameworks, sem build step, sem chave de API.

Criado como projeto de portfólio para praticar consumo de API (fetch/async), manipulação de DOM e animações CSS.

**▶ [Abrir o app](https://hugokaua.github.io/weather-app/)**

## ✨ Funcionalidades

- **Busca de cidade** com autocomplete (via API de geocoding gratuita)
- **Geolocalização**: um clique usa sua localização atual
- **Fundo animado** que muda de acordo com o clima real: sol pulsante, nuvens flutuando, chuva caindo, neve, céu estrelado à noite
- **Previsão de 5 dias**
- **Alternância °C / °F**
- Estados de carregamento e erro tratados (não trava nem quebra se a API falhar)
- 100% responsivo (mobile-first)

## 🔌 API utilizada

[Open-Meteo](https://open-meteo.com) — gratuita, sem necessidade de cadastro ou chave de API:
- **Geocoding API**: converte nome de cidade em coordenadas
- **Forecast API**: clima atual + previsão diária

## 🚀 Como rodar

Não precisa de instalação nem build. É só abrir o `index.html` no navegador — mas para o `fetch` funcionar sem restrições de CORS locais, o ideal é servir os arquivos com um servidor simples:

```bash
# Python
python3 -m http.server 8000

# ou Node (com o pacote 'serve')
npx serve .
```

Depois acesse `http://localhost:8000`.

## 🛠️ Stack

HTML5 · CSS3 (animações, glassmorphism, variáveis CSS) · JavaScript (ES6+, Fetch API, async/await) · Open-Meteo API

## 📄 Licença

MIT
