// 把 /photos/... 这类站内绝对路径挂到部署基址下：本地 ./，GitHub Pages /disneyland-pocket/
export const withBase = (path: string) => import.meta.env.BASE_URL + path.replace(/^\//, '')
