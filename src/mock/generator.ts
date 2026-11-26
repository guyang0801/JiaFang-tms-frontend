export interface MockField {
  name: string
  label: string
  type: string
  required: boolean
  in_form: boolean
}

export const generateRecord = (fields: MockField[], seed = 1): Record<string, any> => {
  const record: Record<string, any> = {}
  for (const field of fields) {
    switch (field.type) {
      case 'boolean':
        record[field.name] = true
        break
      case 'number':
        record[field.name] = seed
        break
      case 'date':
        record[field.name] = '2026-11-26'
        break
      default:
        record[field.name] = `${field.label}-mock-${seed}`
    }
  }
  return record
}

export const success = (data: any) => ({ code: 0, data, msg: '' })

export const failure = (code: number, msg: string) => ({ code, data: null, msg })
