# Changelog

## 1.1.0 (2026-12-28)

- **Salvar não perde mais o que foi mexido durante o envio:** a carta é salva como estava no clique, e as mudanças seguintes continuam abertas.
- **Desfazer depois de salvar** não faz mais a carta esquecer o arquivo já salvo.
- **Criaturas grandes continuam grandes:** o token mantém a largura que tinha, e a opção "Em pé" também vale para tokens que já estão na cena.
- Imagem colada ou embutida num ator é enviada para a pasta do mundo. Antes o endereço era cortado e a imagem sumia.
- Carta feita com um modelo que foi apagado abre com uma moldura do módulo no lugar, sem erro.
- Nomes de arquivo com caracteres especiais não travam mais o editor.
- Fechar a janela durante um envio não perde mais o salvamento nem a imagem.
- A ligação entre a carta e o ator fica salva.
- **Interface refeita:** ícones de linha próprios, modelos e cartas acessíveis pelo teclado e foco mantido depois de cada mudança.

## 1.0.0

- Primeira versão (Foundry v13, só o mestre).
- Editor de cartas-token com prévia ao vivo: arrastar, zoom com a roda, girar, espelhar, preencher ou mostrar inteira, ajuste fino pelo teclado, desfazer e refazer.
- Os três modelos do mestre (Jogadores, NPC e Inimigo) com recorte da cor chapada sem franja, e ajuste de matiz, saturação e brilho da moldura.
- Importação de modelos próprios (PNG com cor chapada), com detecção da cor, conta-gotas e tolerância.
- 13 molduras desenhadas pelo módulo, todas editáveis:
  - 3 formatos de carta e 10 janelas;
  - 14 metais e 8 conjuntos de ornamentos;
  - 11 fundos;
  - "Salvar como modelo".
- Fundo atrás da imagem, sombra interna, nome na carta com fita ou placa (arrastável).
- Salvar na pasta do mundo por categoria, biblioteca de cartas reeditáveis e rascunho automático.
- Usar como novo ator, ator existente (com os tokens da cena) ou tokens selecionados.
- Entradas: botão na aba Atores, controles de Token, menu de botão direito do ator, menu das configurações, atalho e API.
