import { defineStore } from 'pinia'
import { store } from '@/store'
import { cloneDeep } from 'lodash-es'
import remainingRouter from '@/router/modules/remaining'
import { flatMultiLevelRoutes, generateRoute } from '@/utils/routerHelper'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'

const { wsCache } = useCache()

// 甲方口径（2026-11-30）：单网址双身份。侧边栏只保留「首页（静态路由）+ 本端功能树菜单」，
// 芋道自带示例菜单（作者动态/工作台遗留/Boot·Cloud 开发文档/消息中心/审计日志…）不进导航。
// 白名单=功能规划清单（P2/G2 V0.2）确认的一级菜单名，按账号类型分端：
//   内部员工（account_type=1）→ 管理端 01~09；承运商（account_type=2）→ 承运商端 01~05。
// 后端 getPermissionInfo 已按账号类型硬切菜单（超管不例外），此处前端白名单是第二道隔离。
const ADMIN_MENU_WHITELIST: string[] = [
  '工作台',
  '基础资料',
  '设置中心',
  '运力资源',
  '运输管理',
  '异常管理',
  '成本与结算',
  '报表分析',
  '系统管理'
]
const CARRIER_MENU_WHITELIST: string[] = [
  '我的资料',
  '运输管理',
  '异常管理',
  '应收管理',
  '应付管理'
]
const getMenuWhitelist = (): string[] => {
  // generateRoutes 在 userStore.setUserInfoAction() 之后调用，用户信息已就绪
  const cachedUser = wsCache.get(CACHE_KEY.USER) as { user?: { accountType?: number } } | undefined
  const accountType = cachedUser?.user?.accountType ?? 1
  return accountType === 2 ? CARRIER_MENU_WHITELIST : ADMIN_MENU_WHITELIST
}
// 甲方口径（2026-11-26）：租户套餐不作为独立菜单暴露；套餐仍作为租户表单内的固定选项保留。
// 仅隐藏导航入口，不移除动态路由，直接访问地址仍可用。
const HIDDEN_MENU_NAMES = ['租户套餐']
const applyHiddenMenus = (menus: AppCustomRouteRecordRaw[] = []): AppCustomRouteRecordRaw[] =>
  menus.map((m) => {
    const item: AppCustomRouteRecordRaw = m.children
      ? { ...m, children: applyHiddenMenus(m.children) }
      : { ...m }
    return HIDDEN_MENU_NAMES.includes(String(m.name)) ? { ...item, visible: false } : item
  })
const filterMenus = (menus: AppCustomRouteRecordRaw[] = []): AppCustomRouteRecordRaw[] => {
  const whitelist = getMenuWhitelist()
  return applyHiddenMenus(menus.filter((m) => whitelist.includes(String(m.name))))
}

export interface PermissionState {
  routers: AppRouteRecordRaw[]
  addRouters: AppRouteRecordRaw[]
  menuTabRouters: AppRouteRecordRaw[]
  menuRootPath: string
}

export const usePermissionStore = defineStore('permission', {
  state: (): PermissionState => ({
    routers: [],
    addRouters: [],
    menuTabRouters: [],
    menuRootPath: ''
  }),
  getters: {
    getRouters(): AppRouteRecordRaw[] {
      return this.routers
    },
    getAddRouters(): AppRouteRecordRaw[] {
      return flatMultiLevelRoutes(cloneDeep(this.addRouters))
    },
    getMenuTabRouters(): AppRouteRecordRaw[] {
      return this.menuTabRouters
    },
    getMenuRootPath(): string {
      return this.menuRootPath
    }
  },
  actions: {
    // 生成失败（如菜单数据异常导致 generateRoute 抛错）时返回的 Promise 拒绝，且不修改 addRouters、routers
    async generateRoutes(): Promise<void> {
      // 获得菜单列表，它在登录的时候，setUserInfoAction 方法中已经进行获取
      let res: AppCustomRouteRecordRaw[] = []
      const roleRouters = wsCache.get(CACHE_KEY.ROLE_ROUTERS)
      if (roleRouters) {
        res = roleRouters as AppCustomRouteRecordRaw[]
      }
      const routerMap: AppRouteRecordRaw[] = generateRoute(filterMenus(res))
      // 动态路由，404一定要放到最后面
      // preschooler：vue-router@4以后已支持静态404路由，此处可不再追加
      const addRouters = routerMap.concat([
        {
          path: '/:path(.*)*',
          // redirect: '/404',
          component: () => import('@/views/Error/404.vue'),
          name: '404Page',
          meta: {
            hidden: true,
            breadcrumb: false
          }
        }
      ])
      // 渲染菜单的所有路由
      const routers = cloneDeep(remainingRouter).concat(routerMap)
      // 全部生成成功后再一起写入
      this.addRouters = addRouters
      this.routers = routers
    },
    setMenuTabRouters(routers: AppRouteRecordRaw[]): void {
      this.menuTabRouters = routers
    },
    setMenuRootPath(path: string): void {
      this.menuRootPath = path
    }
  },
  persist: false
})

export const usePermissionStoreWithOut = () => {
  return usePermissionStore(store)
}
