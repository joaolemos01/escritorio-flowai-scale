# Escritório FlowAI Scale

Escritório virtual 3D low-poly da FlowAI Scale: cada projeto é uma sala. Nesta fase o prédio está vazio; os agentes
chegam nas próximas.

## Rodar

```bash
npm install
npm run dev
```

Abra http://127.0.0.1:5190. Arraste para girar, use a roda para aproximar e clique numa sala para ir até ela.

Funciona também no celular, em pé ou deitado.

## Colocar dentro de um site

```bash
npm run site -- caminho/do/site/public/escritorio
```

Gera a versão que mora em `/escritorio`, com o botão "Voltar ao site".

## Acrescentar uma sala

Uma entrada no fim de `src/dados/salas.ts`. Posição, paredes, mesas e lista saem dela.

## Créditos

Modelos 3D da Polyfork, CC BY 4.0: veja [CREDITOS.md](CREDITOS.md). O código ainda não tem licença aberta.
