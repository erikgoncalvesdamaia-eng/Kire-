# Kireconnecthub

Crie a plataforma KIRE Connect — a central oficial de integração, interoperabilidade e barramento de eventos (Event Bus) do ecossistema KIRE e de serviços externos.

1. PROPÓSITO E ARQUITETURA
O KIRE Connect é uma central intermediária independente (um "cabo inteligente / hub de comunicação") que conecta sistemas diferentes sem que eles compartilhem o mesmo banco de dados. Ele recebe eventos, valida autenticação, mapeia/traduz estruturas de dados e entrega ao destinatário com logs, idempotência e segurança.

2. IDENTIDADE VISUAL E DESIGN SYSTEM
Construa uma interface moderna, profissional, tecnológica e minimalista:
- Fundo principal: #07090D
- Superfícies/Cards: #0E131B
- Bordas e divisores: #1E293B
- Destaque primário (Verde conexão): #10B981
- Destaque secundário (Ciano dados): #06B6D4
- Alertas e falhas: Âmbar e Vermelho (#EF4444)
- Tipografia: Títulos fortes e modernos, corpo limpo e legível. Sem tema claro.

3. ESTRUTURA DE NAVEGAÇÃO (Sidebar moderna)
1. Visão Geral (Dashboard com nós de rede e métricas de tráfego)
2. Catálogo de Conectores (Bolsa de aplicativos disponíveis)
3. Minhas Conexões (Sistemas ativos, chaves e credenciais)
4. Mapeador de Campos (Tradutor visual de dados de Origem → Destino)
5. Simulador de Eventos (Ambiente de testes para disparar payloads e ver resposta em tempo real)
6. Logs e Monitoramento (Tabela de auditoria de requisições com status, latência e payloads)
7. API Keys e Bridge (Configuração de credenciais e endpoints)

4. MÓDULOS E FUNCIONALIDADES PRINCIPAIS

A. Dashboard — Visão Geral:
- Cards de métricas: Conexões Ativas, Eventos Processados (24h), Taxa de Sucesso (%) e Latência Média (ms).
- Mapa Visual de Conexões: Diagrama interativo mostrando o KIRE Connect no centro conectando nós (KIREVENT, KIRE Business, Webhooks externos).
- Feed de Atividade Recente: Lista ao vivo dos últimos eventos trafegados.

B. Catálogo de Conectores:
Cards organizados por categoria (Oficiais KIRE, Pagamentos, IA, Ferramentas):
- KIREVENT (Oficial - Ingressos, Check-in, Comanda de Bar)
- KIRE Business (Oficial - CRM, Vendas de Promotores, Comissões)
- KIRE ID (Oficial - Autenticação e Perfil Único)
- Webhook Personalizado (Genérico para qualquer sistema externo)
- ChatGPT / Gemini (Conector de IA para processamento de eventos)
- Planilhas / Google Sheets (Exportação automática)
Cada card com botão "Conectar", detalhes de eventos suportados e versão do conector.

C. Protocolo Universal de Eventos (Envelope Padrão):
Implementar no backend/simulador o suporte ao formato universal:
{
  "event_id": "evt_unique_uuid",
  "event": "ticket.purchased",
  "timestamp": "2026-12-07T14:00:00Z",
  "source": "kirevent",
  "destination": "kire_business",
  "environment": "sandbox",
  "data": { ... }
}

D. Simulador Interativo:
Permitir selecionar um evento modelo (ex: ticket.purchased, ticket.checked_in, menu.order_paid), editar o JSON no editor embutido, clicar em "Disparar Simulação" e ver o resultado na hora:
- Status HTTP (200 OK ou erro)
- Tempo de resposta em ms
- Registro adicionado automaticamente na tela de Logs

E. Mapeador de Campos (Data Mapper):
Interface para mapear chaves entre dois sistemas (ex: mapear `valor_compra` do KIREVENT para `amount` do sistema de destino, ou formatar centavos para reais).

F. Logs & Monitoramento:
Tabela com busca e filtros (Por Aplicativo de Origem, Status de Sucesso/Falha, Ambiente Sandbox/Live). Ao clicar em um log, abrir gaveta lateral exibindo o payload completo de envio e a resposta recebida.

G. API Keys & Bridge:
Geração de chaves secretas para aplicativos conectarem na Bridge, exibição do endpoint receptor universal (/api/public/events) e instruções claras de integração.

Crie dados iniciais ricos e realistas em modo Sandbox para demonstrar o fluxo de eventos acontecendo entre o KIREVENT e o KIRE Business logo na primeira inicialização.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://kireconnecthub.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b165344d-c19c-46c5-819f-be7986648abe).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
