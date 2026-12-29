const dns = require('node:dns/promises')

// Use Windows DNS for Atlas discovery when Prisma's resolver cannot route queries.
async function resolveAtlasUrl(value) {
  if (process.platform !== 'win32' || !value?.startsWith('mongodb+srv://')) return value
  const url = new URL(value)
  if (!url.hostname.endsWith('.mongodb.net') || url.searchParams.has('srvMaxHosts')) return value

  const [records, txt] = await Promise.all([
    dns.resolveSrv('_mongodb._tcp.' + url.hostname),
    dns.resolveTxt(url.hostname).catch(error => {
      if (error.code === 'ENODATA') return []
      throw error
    }),
  ])
  const domain = url.hostname.slice(url.hostname.indexOf('.'))
  if (!records.length || txt.length > 1) throw new Error('Invalid Atlas DNS records')
  const hosts = records.map(({ name, port }) => {
    if (!name.endsWith(domain) || !/^[a-z0-9.-]+$/i.test(name)) {
      throw new Error('Unexpected Atlas host')
    }
    return name + ':' + port
  })
  const options = url.searchParams
  for (const [key, val] of new URLSearchParams(txt[0]?.join(''))) {
    if (!['authSource', 'replicaSet', 'loadBalanced'].includes(key)) {
      throw new Error('Unexpected Atlas DNS option')
    }
    if (!options.has(key)) options.set(key, val)
  }
  if (!options.has('tls') && !options.has('ssl')) options.set('tls', 'true')
  const credentials = url.username ? url.username + ':' + url.password + '@' : ''
  return 'mongodb://' + credentials + hosts.join(',') + url.pathname + '?' + options
}

module.exports = resolveAtlasUrl
