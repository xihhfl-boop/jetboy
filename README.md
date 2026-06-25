# Jet Boy 纪念网站

这是一个以电影《Jet Boy》纪念演员 Branden Nadon，并祝福导演 Dave Schultz 的纪念网站。

## 直接预览

可以直接打开 `public/index.html` 预览页面。此方式下留言会保存在当前浏览器本地。

## 多人留言运行方式

安装 Node.js 后，在项目目录运行：

```bash
npm start
```

然后访问：

```text
http://localhost:4173
```

通过服务器访问时，留言会保存到 `data/messages.json`，其他访问同一服务的人也能看到留言。
