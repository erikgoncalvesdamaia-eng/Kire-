CREATE TABLE public.connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  connector text NOT NULL, name text NOT NULL, status text NOT NULL DEFAULT 'active',
  environment text NOT NULL DEFAULT 'sandbox', endpoint text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.event_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL UNIQUE, event text NOT NULL, source text NOT NULL, destination text NOT NULL,
  environment text NOT NULL DEFAULT 'sandbox', status_code int NOT NULL, success boolean NOT NULL,
  latency_ms int NOT NULL, payload jsonb NOT NULL, response jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, prefix text NOT NULL,
  key_hash text NOT NULL UNIQUE, environment text NOT NULL DEFAULT 'sandbox', revoked boolean NOT NULL DEFAULT false,
  last_used_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.field_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source text NOT NULL, destination text NOT NULL,
  event text NOT NULL, rules jsonb NOT NULL DEFAULT '[]', updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source, destination, event));
GRANT ALL ON public.connections, public.event_logs, public.api_keys, public.field_mappings TO service_role;
ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_mappings ENABLE ROW LEVEL SECURITY;

INSERT INTO public.connections (connector, name, status, environment, endpoint) VALUES
('kirevent','KIREVENT · Festival Verão 2026','active','sandbox','https://kirevent.app/hooks/kire-connect'),
('kire_business','KIRE Business · CRM Promotores','active','sandbox','https://business.kire.app/api/inbound'),
('kire_id','KIRE ID · Autenticação','active','sandbox','https://id.kire.app/events'),
('webhook','Webhook · ERP Financeiro','paused','sandbox','https://erp.exemplo.com.br/webhooks/kire');

INSERT INTO public.field_mappings (source, destination, event, rules) VALUES
('kirevent','kire_business','ticket.purchased','[{"from":"valor_compra","to":"amount","transform":"cents_to_reais"},{"from":"comprador.nome","to":"customer.name","transform":"none"},{"from":"comprador.email","to":"customer.email","transform":"lowercase"},{"from":"codigo_promotor","to":"promoter_id","transform":"uppercase"},{"from":"lote","to":"batch","transform":"none"}]');

INSERT INTO public.event_logs (event_id, event, source, destination, environment, status_code, success, latency_ms, payload, response, created_at)
SELECT 'evt_' || replace(gen_random_uuid()::text,'-',''), e.ev, e.src, e.dst, 'sandbox',
  CASE WHEN g % 17 = 0 THEN 500 WHEN g % 11 = 0 THEN 422 ELSE 200 END,
  NOT (g % 17 = 0 OR g % 11 = 0),
  40 + (g * 37) % 260,
  jsonb_build_object('event', e.ev, 'source', e.src, 'destination', e.dst, 'environment','sandbox',
    'data', jsonb_build_object('pedido_id','PED-' || (10400+g), 'valor_compra', 4500 + (g*730) % 25000,
      'comprador', jsonb_build_object('nome', (ARRAY['Ana Souza','Bruno Lima','Carla Mendes','Diego Rocha','Elisa Prado'])[1+g%5], 'email','cliente' || g || '@email.com'),
      'codigo_promotor', 'prm_' || (100 + g%7), 'lote','2º lote')),
  CASE WHEN g % 17 = 0 THEN '{"error":"destination_unavailable","message":"Timeout ao contatar destino"}'::jsonb
       WHEN g % 11 = 0 THEN '{"error":"validation_failed","message":"Campo customer.email inválido"}'::jsonb
       ELSE '{"ok":true,"delivered":true}'::jsonb END,
  now() - (g * interval '23 minutes')
FROM generate_series(1,60) g
CROSS JOIN LATERAL (SELECT
  (ARRAY['ticket.purchased','ticket.checked_in','menu.order_paid','promoter.commission_earned','user.created'])[1+g%5] ev,
  (ARRAY['kirevent','kirevent','kirevent','kire_business','kire_id'])[1+g%5] src,
  (ARRAY['kire_business','kire_business','kire_business','webhook','kirevent'])[1+g%5] dst) e;