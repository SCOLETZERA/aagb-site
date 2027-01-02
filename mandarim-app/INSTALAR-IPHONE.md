# Instalar o Mandarim no iPhone

Funciona no iPhone com iOS 15 ou mais novo.

A Apple não deixa instalar um arquivo direto no iPhone, como acontece com o APK no Android.
O `Mandarim.ipa` precisa ser assinado com um Apple ID. Há dois caminhos.

## Grátis, com um computador (renova a cada 7 dias)

1. No computador (Windows ou Mac), instale o Sideloadly pelo site oficial, sideloadly.io.
   No Windows ele também pede o iTunes e o iCloud baixados do site da Apple, não da Microsoft Store.
2. Ligue o iPhone no computador com o cabo e toque em **Confiar** no iPhone.
3. Abra o Sideloadly, arraste o `Mandarim.ipa` para ele, escreva seu Apple ID e clique em **Start**.
   O Sideloadly não é da Apple. Se preferir, crie um Apple ID só para isso.
4. No iPhone, abra **Ajustes > Geral > VPN e Gerenciamento de Dispositivo**, toque no seu Apple ID e em **Confiar**.
5. No iOS 16 ou mais novo, ligue também **Ajustes > Privacidade e Segurança > Modo de Desenvolvedor** e reinicie o iPhone.

Depois de 7 dias o app para de abrir. Repita o passo 3 com o **mesmo Apple ID**, sem apagar o app, e o progresso continua.
Se você apagar o app, o progresso é apagado junto.

## Pago, sem renovar toda semana

Com uma conta de desenvolvedor da Apple (US$ 99 por ano), a assinatura vale 1 ano, e dá para distribuir pelo TestFlight ou pela App Store.

## De onde vem o arquivo

O GitHub compila o app num Mac a cada mudança: aba **Actions**, **Build Mandarim iOS**, arquivo `mandarim-iphone`.
