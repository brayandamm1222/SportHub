# SportHub - Seu App Esportivo Premium 🏆

O **SportHub** é uma plataforma moderna e completa, desenvolvida com Angular 19 e Ionic 8 utilizando componentes *Standalone*, projetada para ajudar atletas e entusiastas a rastrearem seus treinos, acompanharem métricas e participarem de eventos na comunidade.

## 🌟 Principais Funcionalidades

- **Dashboard Integrado:** Visão rápida dos treinos recentes, próximos eventos confirmados e atalhos rápidos.
- **Gerenciamento de Treinos:** Adicione, edite e acompanhe seus treinos, com estimativa inteligente de calorias gastas.
- **Eventos Esportivos:** Veja eventos disponíveis na comunidade e confirme ou cancele sua participação com um toque.
- **Estatísticas Avançadas:** Acompanhe seu volume de treinamento com gráficos dinâmicos de barra criados em CSS puro e distribuições percentuais de seus esportes.
- **Perfil do Atleta:** Personalize suas informações pessoais e tenha cálculo automático do seu IMC (Índice de Massa Corporal) em tempo real com indicador visual de cor.
- **Segurança:** Autenticação completa de rotas, mantendo seus dados privados e seguros.
- **Persistência Híbrida Inteligente:** Arquitetado para usar LocalStorage (fallback instantâneo offline) e preparado nativamente para escalar usando Firebase Firestore (Online).

## 🎨 Design e Acessibilidade

- **Aesthetic Neon Dark:** Interface construída com base em um tema premium *Deep Slate* acompanhado de luzes em neon verdes (Athletic Green) para contrastes modernos.
- **Totalmente Acessível:** Implementação seguindo diretrizes WCAG com `aria-labels`, gestão de foco, e micro-animações visuais ricas e responsivas em todas as telas.

## 🚀 Como Iniciar

### Pré-requisitos
- Node.js (v18+)
- Angular CLI e Ionic CLI instalados globalmente.

### Rodando o Projeto

1. Instale as dependências:
   ```bash
   npm install
   ```

2. Execute o servidor de desenvolvimento:
   ```bash
   npm run start
   ```
   *O projeto rodará em [http://localhost:4200](http://localhost:4200).*

3. Para criar o Build de Produção:
   ```bash
   npm run build
   ```
   *Os arquivos ficarão na pasta `www/`.*

## 🛠 Arquitetura do Projeto

- **/pages**: As 5 páginas principais estruturadas em diretórios separados (`auth`, `dashboard`, `workouts`, `events`, `stats`, `profile`).
- **/services**: Contém `auth.service.ts` e `database.service.ts` concentrando as lógicas de negócio e as camadas de dados isoladas da view.
- **/models**: Interfaces TypeScript (modelos fortes) para `User`, `Workout` e `Event`.
- **/theme & /global.scss**: Regras de CSS e variáveis globais CSS unificando toda a estrutura responsiva do tema SportHub.
