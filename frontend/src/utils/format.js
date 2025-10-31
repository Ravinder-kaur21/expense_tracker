export function formatCurrency(value){
  try{
    return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(value)
  }catch(e){
    return value
  }
}

export function formatDate(iso){
  if(!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString()
}
