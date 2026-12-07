# Lumen — organização pessoal

Lumen é um aplicativo de organização pessoal com uma interface escura, responsiva e instalável. O projeto foi criado para ser simples de usar, gratuito para executar e livre para modificar.

## O que já funciona

- **Visão geral:** resumo de tarefas, hábitos e progresso.
- **Tarefas:** criar, editar, excluir, concluir, definir data e prioridade.
- **Hábitos:** criar hábitos, marcar o dia e acompanhar sequências.
- **Agenda:** calendário mensal com tarefas por data.
- **Anotações:** guardar ideias e lembretes.
- **Assistente local:** entende comandos simples em português mesmo sem um modelo externo. Esse modo básico não é um LLM. Para respostas generativas mais flexíveis, conecte o Ollama.
- **Armazenamento local:** tarefas, hábitos, anotações e conversa ficam no `localStorage` do navegador.
- **Backup:** exportar e importar um arquivo JSON pelo menu “Meu espaço”.
- **PWA:** pode ser instalada como aplicativo em navegadores compatíveis e mantém a interface básica disponível offline após a primeira visita.

## Requisitos

- Node.js 18 ou superior para executar o servidor local.
- Um navegador moderno.
- Opcional: Ollama instalado em um computador para conectar um modelo de linguagem local.

O núcleo do aplicativo não exige conta, chave de API, assinatura ou serviço pago. A conexão com Ollama também pode ser executada localmente, sem enviar a conversa para um serviço externo.

## Executar o Lumen

1. Extraia a pasta do projeto.
2. Abra um terminal dentro da pasta `lumen-organizer`.
3. Execute:

   ```bash
   node server.mjs
   ```

4. Abra `http://localhost:4173` no navegador.

Não é necessário instalar pacotes npm: o servidor usa módulos nativos do Node.js.

## Conectar uma IA local (opcional)

Sem Ollama, o assistente continua oferecendo comandos básicos e respostas locais para organizar tarefas e rotina. Para respostas geradas por um modelo de linguagem:

1. Instale o Ollama no computador que executará o modelo.
2. Baixe um modelo que caiba nos recursos do computador. Uma opção leve para começar é `qwen2.5:1.5b` (aproximadamente 986 MB no catálogo do Ollama).
3. No terminal, baixe o modelo:

   ```bash
   ollama pull qwen2.5:1.5b
   ```

4. Inicie o servidor do Lumen na mesma máquina. Por padrão, o servidor procura o Ollama em `http://127.0.0.1:11434`.
5. Reabra ou atualize o Lumen. O indicador no topo e na tela do assistente mostrará se a conexão foi detectada.

Para usar outro modelo, defina a variável `OLLAMA_MODEL` antes de iniciar o servidor. Exemplo no PowerShell:

```powershell
$env:OLLAMA_MODEL="llama3.2:3b"
node server.mjs
```

Exemplo no macOS/Linux:

```bash
OLLAMA_MODEL=llama3.2:3b node server.mjs
```

A API do Ollama é chamada apenas pelo servidor local. A chave de API não é necessária e nenhuma chave secreta fica no JavaScript do navegador.

## Abrir no celular pela rede local

É possível deixar o servidor e o Ollama em um computador e abrir o Lumen no celular conectado à mesma rede Wi-Fi:

1. Inicie o servidor com `HOST=0.0.0.0`.
2. Descubra o endereço IP local do computador.
3. No celular, abra `http://IP-DO-COMPUTADOR:4173`.
4. O computador precisa continuar ligado e na mesma rede para a conexão com o modelo local funcionar.

Exemplo no PowerShell:

```powershell
$env:HOST="0.0.0.0"
node server.mjs
```

Não exponha esse servidor diretamente à internet sem adicionar autenticação, HTTPS e outras proteções. A configuração padrão aceita conexões apenas do próprio computador.

## Instalar como aplicativo

Depois de abrir o endereço em um navegador compatível, use a opção **Instalar aplicativo** ou **Adicionar à tela inicial**. A instalação aparece quando o navegador reconhece os requisitos do PWA. Para o modo offline, abra o aplicativo pelo menos uma vez enquanto estiver conectado.

## Publicar uma versão gratuita na internet (sem IA externa)

O Lumen também pode funcionar como site estático, sem executar o servidor Node.js. Isso permite publicar a interface gratuitamente em um serviço de hospedagem estática, por exemplo, GitHub Pages. Nessa modalidade, tarefas, hábitos, agenda, anotações, backup e o assistente local funcionam no navegador. A conexão com Ollama exige executar `server.mjs` em um computador.

Para publicar com GitHub Pages:

1. Crie um repositório no GitHub.
2. Envie para a pasta principal do repositório os arquivos `index.html`, `styles.css`, `app.js`, `manifest.json`, `sw.js`, `favicon.svg`, `icon-192.png` e `icon-512.png`.
3. Nas configurações do repositório, abra **Pages** e configure a publicação a partir da branch principal (`main`), na pasta raiz (`/root`).
4. Abra o endereço de site indicado pelo GitHub.

O repositório precisa estar público para usar o GitHub Pages no plano gratuito comum. O código será visível e modificável, como desejado. Não coloque dados pessoais nos arquivos do repositório: os dados de uso ficam no navegador de cada pessoa.

## Onde os dados ficam

Os dados são armazenados no armazenamento local do navegador (`localStorage`). Isso significa:

- não há conta ou sincronização automática entre dispositivos;
- limpar os dados do navegador pode apagar tarefas e notas;
- a sincronização em nuvem ainda não está implementada;
- a conversa fica no mesmo dispositivo e navegador.

Antes de apagar os dados do navegador, copie informações importantes para outro lugar.

## Estrutura do projeto

```text
lumen-organizer/
├── index.html       # estrutura das telas
├── styles.css       # identidade visual e layout responsivo
├── app.js           # lógica, telas, tarefas, hábitos e assistente local
├── server.mjs       # servidor web e integração opcional com Ollama
├── manifest.json    # configuração de aplicativo instalável
├── sw.js            # cache da interface para uso offline
├── favicon.svg      # ícone do Lumen
├── icon-192.png     # ícone instalável (192 px)
├── icon-512.png     # ícone instalável (512 px)
├── README.md        # este guia
└── LICENSE          # licença MIT
```

## Personalizar

- Cores, espaçamentos e tipografia: `styles.css` (variáveis no início do arquivo).
- Telas e componentes: `index.html`.
- Funcionalidades, regras locais e comandos: `app.js`.
- Instruções da IA e conexão com Ollama: `server.mjs`.

Depois de modificar os arquivos, atualize o navegador. Se uma versão antiga continuar aparecendo no modo PWA, feche e abra o aplicativo novamente ou limpe os dados do site para atualizar o cache.

## Próximas melhorias possíveis

- Exportar e importar backup JSON.
- Repetição de tarefas e lembretes configuráveis.
- Planejamento semanal com blocos de tempo.
- A IA criar/editar tarefas por ações estruturadas com confirmação da pessoa.
- Sincronização opcional entre dispositivos.
- Testes automatizados e acessibilidade ampliada.

## Licença

MIT. Consulte o arquivo `LICENSE`.
