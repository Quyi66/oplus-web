(function () {
    'use strict';

    var app = angular.module('oplus.commons', ['toaster', 'ui.bootstrap', 'vs-repeat', 'angularFileUpload']);
    app.provider('commonsConfig', function CommonsConfigProvider() {
        // console.log('CommonsConfigProvider');
        var defaultUnresolvedVar;

        this.setDataExDefaultUnresolvedVar = function (value) {
            defaultUnresolvedVar = value;
            // console.log('setDataExDefaultUnresolvedVar="' + defaultUnresolvedVar + '"');
        }

        this.$get = [function () {
            return {
                getDataExDefaultUnresolvedVar: function () {
                    // console.log('getDataExDefaultUnresolvedVar="' + defaultUnresolvedVar + '"');
                    return defaultUnresolvedVar;
                }
            }
        }];
    });
})();
