# Galeria do Capim-Cidreira Spa

A **vitrine com três fotografias selecionadas** aparece novamente logo após a abertura do site, antes dos tratamentos. O link **Explorar nossa galeria** abre a página `galeria.html`, com três álbuns separados: Ambiente, Atendimento e Momentos.

## Como acrescentar imagens

1. Copie JPG, PNG, WebP ou AVIF para `public/galeria/`. Use nomes sem espaço nem acentos, por exemplo `recepcao.webp`.
2. Opcional: para acelerar a página, prepare uma miniatura WebP em `public/galeria/thumbs/`, de preferência com largura máxima de 960 px.
3. Cadastre cada arquivo no manifesto `public/galeria/fotos.json`:

```json
{
  "src": "/galeria/recepcao.webp",
  "thumb": "/galeria/thumbs/recepcao.webp",
  "title": "Um ambiente preparado para você",
  "alt": "Fotografia da recepção do Spa",
  "category": "ambientes",
  "featured": true
}
```

4. As categorias válidas são `ambientes`, `atendimentos` ou `detalhes`. Use `featured: true` em apenas **uma foto por categoria** (`ambientes`, `atendimentos`, `detalhes`): a página inicial apresenta exatamente três cartões, nesta ordem, com os nomes Ambiente, Atendimento e Momentos. A ordem no JSON determina a sequência dentro de cada álbum.
5. Na página completa, cada álbum mostra inicialmente até seis fotografias e oferece **Ver mais** quando houver outras. As fotos são ampliadas ao clicar; no celular, mantém-se o formato original.
6. Execute `npm run build`. Publique o **conteúdo da pasta `dist/`**, incluindo `galeria.html`, os arquivos em `assets/` e a pasta `galeria/`, na hospedagem.

A vitrine se mantém curta mesmo com muitos arquivos no manifesto. A página completa aceita até 200 registros válidos. Não há upload pelo painel administrativo nesta versão: fotos e legendas são gerenciadas por arquivos.

**Privacidade:** publique fotos identificáveis de clientes somente com autorização, e retire metadados de localização antes da publicação.

Backup anterior à reorganização: `../_backup_site_capim_galeria_20260929/`.
