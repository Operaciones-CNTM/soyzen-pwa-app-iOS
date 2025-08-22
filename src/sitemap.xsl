<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0" 
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9"
  exclude-result-prefixes="s">

<xsl:template match="/">
<html>
<head>
<title>Mapa del Sitio</title>
<style>
    body { font-family: Arial, sans-serif; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 8px; border: 1px solid #ddd; text-align: left; }
    th { background-color: #f4f4f4; }
</style>
</head>
<body>
<h2>Mapa del Sitio</h2>
<table>
<tr><th>URL</th><th>Última Modificación</th><th>Prioridad</th></tr>
<xsl:for-each select="s:urlset/s:url">
<tr>
    <td><a href="{s:loc}"><xsl:value-of select="s:loc"/></a></td>
    <td><xsl:value-of select="s:lastmod"/></td>
    <td><xsl:value-of select="s:priority"/></td>
</tr>
</xsl:for-each>
</table>
</body>
</html>
</xsl:template>
</xsl:stylesheet>

