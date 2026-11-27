// 角色管理页面级 Mock（原型态，一页一文件；S5 毕业 = 删本文件 + registry 对应记录同步删除）
// 成员分页演示数据：user-page 为 S5 后端落点（UserPageReqVO 归用户菜单 owner），接口就绪前由 mock 适配器拦截返回
// （CL4：mock 只进 src/mock/ 且只经 main.ts 装载，页面层禁止 import mock）
import type { MockRoute } from './adapter-core'

const roleDemoMembers = [
  { id: 9001, username: 'zhangwei', nickname: '张伟', deptName: '调度中心', status: 0 },
  { id: 9002, username: 'lina', nickname: '李娜', deptName: '天津分公司 · 调度组', status: 0 },
  { id: 9003, username: 'wangfang', nickname: '王芳', deptName: '客服中心', status: 0 },
  { id: 9004, username: 'liqiang', nickname: '李强', deptName: '仓储部', status: 1 },
  { id: 9005, username: 'chenjing', nickname: '陈静', deptName: '财务部', status: 0 }
]

export const roleMockRoutes: MockRoute[] = [
  {
    id: 'role.userPage',
    method: 'GET',
    path: '/system/role/user-page',
    handle: () => ({
      code: 0,
      data: { list: roleDemoMembers, total: roleDemoMembers.length },
      msg: ''
    })
  }
]
