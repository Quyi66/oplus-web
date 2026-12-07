import * as translations from './translations'

export default function customTranslate(template, replacements) {
  replacements = replacements || {}
  var locale = localStorage['oplus.locale'] && localStorage['oplus.locale'].replace('-', '_');
  var localeTrans = translations[locale] || translations['zh_cn'];
  template = localeTrans[template] || template

  return template.replace(/{([^}]+)}/g, function(_, key) {
    var translated = localeTrans[replacements[key]]
    var str = (translated !== null && translated !== undefined) ? translated : replacements[key]
    return str || '{' + key + '}'
  })
}
