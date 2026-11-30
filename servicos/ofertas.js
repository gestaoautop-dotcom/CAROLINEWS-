/* Checkout por faixa.
   Um endereço por faixa. Troque o mailto pelo link do Mercado Pago quando o pagamento estiver ativo.
   Os botões com data-checkout-service e data-checkout-tier leem somente este objeto. */
(function () {
  var checkout = {
    "logo-profissional": {
      "basico": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Logo%20profissional%20%E2%80%94%20B%C3%A1sico%20(R%24%20397)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Logo%20profissional%2C%20faixa%20B%C3%A1sico%20(R%24%20397).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
      "completo": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Logo%20profissional%20%E2%80%94%20Completo%20(R%24%20697)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Logo%20profissional%2C%20faixa%20Completo%20(R%24%20697).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
      "premium": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Logo%20profissional%20%E2%80%94%20Premium%20(R%24%201.297)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Logo%20profissional%2C%20faixa%20Premium%20(R%24%201.297).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
    },
    "identidade-visual": {
      "essencial": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Identidade%20visual%20essencial%20%E2%80%94%20Essencial%20(R%24%20797)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Identidade%20visual%20essencial%2C%20faixa%20Essencial%20(R%24%20797).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
      "completo": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Identidade%20visual%20essencial%20%E2%80%94%20Completo%20(R%24%201.497)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Identidade%20visual%20essencial%2C%20faixa%20Completo%20(R%24%201.497).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
      "premium": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Identidade%20visual%20essencial%20%E2%80%94%20Premium%20(R%24%202.497)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Identidade%20visual%20essencial%2C%20faixa%20Premium%20(R%24%202.497).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
    },
    "kit-instagram": {
      "basico": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Kit%20visual%20para%20Instagram%20%E2%80%94%20B%C3%A1sico%20(R%24%20497)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Kit%20visual%20para%20Instagram%2C%20faixa%20B%C3%A1sico%20(R%24%20497).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
      "completo": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Kit%20visual%20para%20Instagram%20%E2%80%94%20Completo%20(R%24%20897)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Kit%20visual%20para%20Instagram%2C%20faixa%20Completo%20(R%24%20897).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
      "premium": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Kit%20visual%20para%20Instagram%20%E2%80%94%20Premium%20(R%24%201.497)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Kit%20visual%20para%20Instagram%2C%20faixa%20Premium%20(R%24%201.497).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
    },
    "landing-page": {
      "basico": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Landing%20page%20profissional%20%E2%80%94%20B%C3%A1sico%20(R%24%201.497)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Landing%20page%20profissional%2C%20faixa%20B%C3%A1sico%20(R%24%201.497).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
      "completo": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Landing%20page%20profissional%20%E2%80%94%20Completo%20(R%24%202.497)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Landing%20page%20profissional%2C%20faixa%20Completo%20(R%24%202.497).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
      "premium": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Landing%20page%20profissional%20%E2%80%94%20Premium%20(R%24%203.997)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Landing%20page%20profissional%2C%20faixa%20Premium%20(R%24%203.997).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
    },
    "automacao-whatsapp": {
      "basico": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Automa%C3%A7%C3%A3o%20de%20atendimento%20e%20rotina%20%E2%80%94%20B%C3%A1sico%20(R%24%20697)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Automa%C3%A7%C3%A3o%20de%20atendimento%20e%20rotina%2C%20faixa%20B%C3%A1sico%20(R%24%20697).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
      "completo": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Automa%C3%A7%C3%A3o%20de%20atendimento%20e%20rotina%20%E2%80%94%20Completo%20(R%24%201.497)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Automa%C3%A7%C3%A3o%20de%20atendimento%20e%20rotina%2C%20faixa%20Completo%20(R%24%201.497).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
      "premium": "mailto:cwscaroline@gmail.com?subject=Briefing%20%E2%80%94%20Automa%C3%A7%C3%A3o%20de%20atendimento%20e%20rotina%20%E2%80%94%20Premium%20(R%24%202.997)&body=Ol%C3%A1%2C%20Caroline%2C%0A%0AQuero%20come%C3%A7ar%20o%20briefing%20do%20servi%C3%A7o%20Automa%C3%A7%C3%A3o%20de%20atendimento%20e%20rotina%2C%20faixa%20Premium%20(R%24%202.997).%0A%0ANeg%C3%B3cio%3A%0AO%20que%20est%C3%A1%20travando%3A%0ARefer%C3%AAncias%3A%0A",
    },
  };
  window.CWSCheckout = checkout;
  document.querySelectorAll("[data-checkout-service]").forEach(function (el) {
    var service = el.getAttribute("data-checkout-service");
    var tier = el.getAttribute("data-checkout-tier");
    var url = checkout[service] && checkout[service][tier];
    if (url) el.setAttribute("href", url);
  });
})();
