export const checklist = [
  { title:'行前证件与冬日装备', items:[
    ['identity','身份证等购票时使用的有效证件原件'],
    ['booking','核对门票、33VIP 凭证、集合时间和联系人'],
    ['coat','穿防风保暖外套和舒适的包跟鞋'],
    ['gloves','带手套、围巾，夜秀等候时加一层'],
    ['battery','手机和充电宝充满电，带好线'],
    ['water','带空水杯，入园后查直饮水点'],
    ['offline','联网打开手册，备份数据并试一次离线刷新'],
  ]},
  { title:'33VIP 停运协商', items:[
    ['record','截取官方 App 雷鸣山漂流停运页和日期'],
    ['ask','问购票方能否替换项目或退差，确认办理期限'],
    ['retain','留存客服答复，到优速通页保存协商记录'],
  ]},
  { title:'购物与优惠核对', items:[
    ['draw','特选商品线上抽签先看资格，抽中不等于打折'],
    ['coupon','核对优惠中心及套票券的门槛、日期和除外商品'],
    ['duffy','挑达菲前问能否挑脸，按现场规则核对款式和品相'],
    ['store','离园前查迪士尼小镇世界商店营业时间和库存，园内限定款先确认'],
    ['town','迪士尼小镇圣诞树亮灯礼和集市 12.23 周三不举行（只在周五至周日及 12.24、12.31），树可以顺路拍，别专程等'],
  ]},
] as const
export const checkIds:ReadonlySet<string> = new Set(checklist.flatMap(section=>section.items.map(([id])=>id)))
