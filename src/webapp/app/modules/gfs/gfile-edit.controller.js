(function () {
    'use strict';
    angular.module('oplus.gfs').controller('GfileEditCtrl', GfileEditCtrl);

    GfileEditCtrl.$inject = ['$scope', '$state', '$q', 'gfileService', 'config', 'messageService', '$timeout', '$translate', 'modalHelper', 'currentUser'];

    /**
     *
     * @param $scope
     * @param $state
     * @param {gfileService} gfileService
     * @param {object} config
     * @param messageService
     * @param $timeout
     * @param $translate
     * @param modalHelper
     * @param currentUser
     * @param {string=} config.path For update file
     * @param {string=} config.repoType
     * @param {string=} config.repo For new file
     * @param {string=} config.dir For new file
     * @param {function=} config.success Callback when edit succeeds
     * @param {function=} config.cancel Callback when edit canceled
     * @constructor
     */
    function GfileEditCtrl($scope, $state, $q, gfileService, config, messageService, $timeout, $translate, modalHelper, currentUser) {
        var that = this;
        //render code mirror when show content tab
        this.isShowFileContent = false;
        this.isFileContentEditable = false;
        this.isEditFileContent = false;
        this.repoType = config.repoType;
        this.repo = config.repo;
        this.isReadonly = isReadonlyPath(config.path) || isReadonlyPath(config.dir);
        this.ngf = {
            pattern: '', maxSize: config.repoType === 'git' ? '100MB' : '1024MB'
        };
        this.isSaving = false;
        this.close = close;
        this.cancel = cancel;
        this.saveClose = saveClose;
        this.fixJGit = fixJGit;
        this.resetJGit = resetJGit;
        this.refreshJGit = refreshJGit;
        this.saveSettingsClose = saveSettingsClose;
        this.resetSettingClose = resetSettingClose;
        this.saveSyncClose = saveSyncClose;
        this.saveDirClose = saveDirClose;
        this.showFileContent = showFileContent;
        this.editFileContent = editFileContent;
        this.delExternalRepo = delExternalRepo;
        this.openRepoSettings = openRepoSettings;
        this.deleteModels = deleteModels;
        this.goRepo = goRepo;
        this.pullExternalRepos = pullExternalRepos;
        this.requiresRepoAuth = requiresRepoAuth;
        this.canSaveRepoSettings = canSaveRepoSettings;

        loadFile(config);

        var columnDefs = [{
            data: 'externalRepo', title: $translate.instant('gfs.git.type'), render: function (data, type) {
                var label = data ? 'gfs.git.external_repo' : 'gfs.git.built_repo';
                if (type !== 'display') return $translate.instant(label);
                var style = data ? 'badge-info' : 'badge-secondary';
                return '<span class="badge badge-pill ' + style + '" translate="' + label + '"></span>';
            }
        }, {
            data: 'repoName', title: $translate.instant('gfs.git.repo_name'), render: function (data, type, row, meta) {
                if (type !== 'display') return data;
                var rowRef = '$ctrl.repoList[' + meta.row + ']';
                return '<a href="" ng-click="$ctrl.goRepo(' + rowRef + ')" ng-bind="' + rowRef + '.repoName"></a>';
            }
        }, {
            data: 'repoUrl', title: $translate.instant('gfs.git.repo_url'), render: function (data, type, row, meta) {
                return type === 'display' ? '<span ng-bind="$ctrl.repoList[' + meta.row + '].repoUrl"></span>' : data;
            }
        }, {
            data: 'branch', title: $translate.instant('gfs.git.branch'), render: function (data, type, row, meta) {
                if (!row.externalRepo) return '';
                if (type !== 'display') return data || $translate.instant('gfs.git.default_branch');
                return '<span ng-bind="$ctrl.repoList[' + meta.row + '].branch || (\'gfs.git.default_branch\' | translate)"></span>';
            }
        }, {
            data: 'updatedBy', title: $translate.instant('common.entity.detail.update_by'), render: function (data, type, row, meta) {
                return type === 'display' ? '<span ng-bind="$ctrl.repoList[' + meta.row + '].updatedBy"></span>' : data;
            }
        }, {
            data: 'updatedAt',
            title: $translate.instant('common.entity.detail.update_at'),
            render: function (data) {
                return data ? $$.formatDate(data, 'YYYY-MM-DD hh:mm:ss') : '';
            }
        }, {
            data: 'id',
            title: $translate.instant('common.entity.detail.operation'),
            className: 'text-center',
            searchable: false,
            orderable: false,
            render: function (data, type, row, meta) {
                if (type !== 'display' || !isManageableRepo(row)) return '';
                var rowRef = '$ctrl.repoList[' + meta.row + ']';
                return '<button type="button" ng-click="$ctrl.openRepoSettings(' + rowRef + ')" class="btn btn-default opx-btn-icon opx-btn-flat" ' +
                    'uaa-has-permission="gfs:view" title="{{\'common.entity.action.edit\' | translate}}"><i class="fa fa-pencil"></i></button>' +
                    '<button type="button" ng-click="$ctrl.delExternalRepo(' + rowRef + ')" class="btn btn-default opx-btn-icon opx-btn-flat" ' +
                    'uaa-has-permission="gfs:view" ng-disabled="$ctrl.isDeleting" title="{{\'common.entity.action.delete\' | translate}}">' +
                    '<i class="fa fa-trash-alt"></i></button>';
            }
        }];

        that.tableConfig = {
            columns: columnDefs, data: [externalRepos], selection: {
                valueData: 'id', labelData: 'repoName', stateFn: function (row) {
                    return isManageableRepo(row) ? '' : 'disabled';
                }
            }, order: [[6, 'desc']], buttons: ['reload']
        };

        function goRepo(row) {
            if (!row) return;
            var dir = row.externalRepo ? gfileService.externalRepoDir(row.repoName) : '';
            cancel();
            $state.go('app.gfs.git_repo_dir', {repo: that.repo, dir: dir});
        }

        function externalRepos() {
            if (!canManageRepos()) return $q.when([]);
            return gfileService.loadCurrentRepo(that.repoType, that.repo).then(function (repos) {
                that.repoList = repos;
                return repos;
            });
        }

        function isManageableRepo(row) {
            return row && row.externalRepo && row.id;
        }

        function canManageRepos() {
            return currentUser.hasPermission('gfs:view');
        }

        function delExternalRepo(row) {
            if (!canManageRepos() || !isManageableRepo(row)) return;
            var label = $translate.instant('gfs.git.delete_confirm_reponame', {repoName: _.escape(row.repoName)});
            confirmRepoDeletion(label, function () {
                return gfileService.delExternalRepo(that.repoType, that.repo, row.repoName);
            });
        }

        function deleteModels() {
            if (!canManageRepos() || !that.repoList) return;
            var selected = that.tableConfig.selectedItems || [];
            var ids = that.repoList.filter(function (row) {
                return isManageableRepo(row) && selected.indexOf(row.id) !== -1;
            }).map(function (row) {
                return row.id;
            });
            if (!ids.length) return;
            var label = $translate.instant('gfs.git.delete_confirm_select', {count: ids.length});
            confirmRepoDeletion(label, function () {
                return gfileService.delBatchExternalRepo(that.repoType, that.repo, ids);
            });
        }

        function confirmRepoDeletion(label, deleteRepos) {
            messageService.confirmDanger($translate.instant('gfs.list.delete_sure'), label, function () {
                if (that.isDeleting || !canManageRepos()) return;
                that.isDeleting = true;
                deleteRepos().then(function (data) {
                    if (data.result === "success") {
                        refreshRepo(!that.isReadonly);
                        messageService.toast('success', $translate.instant('gfs.git.delete.success'));
                    } else {
                        messageService.toast('error', $translate.instant('gfs.git.delete_fail'));
                    }
                }).catch(function (err) {
                    messageService.toast('error', $translate.instant('gfs.git.delete_fail'), err.message || err);
                }).finally(function () {
                    that.isDeleting = false;
                });
            });
        }

        function pullExternalRepos() {
            if (that.isPulling || !canManageRepos()) return;
            that.isPulling = true;
            gfileService.gitPull(that.repoType, that.repo).then(function (data) {
                if (data.result === 'success') {
                    messageService.toast('success', $translate.instant('gfs.git.pull_requested'));
                    $timeout(refreshRepo, 1000);
                } else {
                    messageService.toast('error', $translate.instant('gfs.basic.pull_failed'));
                }
            }).catch(function (err) {
                messageService.toast('error', $translate.instant('gfs.basic.pull_failed'), err.message || err);
            }).finally(function () {
                that.isPulling = false;
            });
        }

        function openRepoSettings(row) {
            if (!canManageRepos() || (row && !isManageableRepo(row))) return;
            var modal = modalHelper.openModal({
                templateUrl: 'app/modules/gfs/gfile-repo-settings.html',
                controllerAs: '$ctrl',
                controller: 'GfileEditCtrl',
                backdrop: 'static',
                resolve: {
                    config: function () {
                        return {
                            repoType: that.repoType,
                            repo: that.repo,
                            externalRepo: row,
                            cancel: function () { modal.dismiss(); },
                            success: function (data) { modal.close(data); }
                        };
                    }
                }
            });
            modal.result.then(function close() {
                $timeout(refreshRepo, 1000);
            }, function dismiss() {
            });
        }

        function loadFile(config) {
            if (config.externalRepoId && canManageRepos()) {
                gfileService.loadCurrentRepo(that.repoType, that.repo).then(function (repos) {
                    var repo = _.find(repos, {id: config.externalRepoId});
                    if (isManageableRepo(repo)) setExternalRepo(repo);
                }).catch(function (err) {
                    messageService.toast('error', $translate.instant('gfs.settings.init_repo_error'), err.message || err);
                });
            } else {
                setExternalRepo(config.externalRepo);
            }
            that.path = config.path;
            that.isNew = !config.path;
            that.fileInfo = {dir: config.dir, syncMode: ''};
            that.isShowFileContent = false;
            that.isEdit = config.isEdit;
            that.dirInfo = {name: config.name, desc: config.desc}
            that.jgitInfo = "";

            if (config.repair) {
                gfileService.jgitInfo(that.repoType, that.repo).then(function (data) {
                    that.jgitInfo = JSON.stringify(data, null, 4);
                });
            }

            if (config.path && config.isFile) {
                gfileService.getFileInfo(that.repoType, that.repo, that.path, true).then(function (data) {
                    that.fileInfo = data;
                    that.isFileContentEditable = !that.isReadonly && gfileService.isFileContentEditable(that.fileInfo.fileContent.mime);
                    // var filename = that.fileInfo.file.name;
                    // that.fileInfo._ext = filename.split('.').pop().toLowerCase();
                }).catch(function (err) {
                    throw err;
                })
            }

            if (that.isNew) {
                // TODO 压缩文件不支持批量解压上传，待优化
                $scope.$watch('$ctrl.fileInfo.file[0].name', function (newVal, oldVal) {
                    that.isZipFile = false;
                    if ((newVal === oldVal || !newVal) || (that.fileInfo.file && that.fileInfo.file.length > 1)) return;
                    that.isZipFile = _.endsWith(newVal, '.zip');
                });
            }
        }

        function setExternalRepo(repo) {
            if (!repo) {
                that.externalRepo = {authType: 'https', branch: '', jobInterval: 10, enableInterval: true};
                return;
            }
            that.externalRepo = {
                id: repo.id,
                repoName: repo.repoName,
                repoUrl: repo.repoUrl,
                branch: repo.branch || '',
                authType: repo.authType,
                jobInterval: parseInt(repo.jobInterval, 10) || 10,
                enableInterval: repo.enableInterval !== false
            };
            that.originalRepo = {repoUrl: repo.repoUrl, authType: repo.authType};
        }

        function requiresRepoAuth() {
            var repo = that.externalRepo;
            return !that.originalRepo || repo.repoUrl !== that.originalRepo.repoUrl || repo.authType !== that.originalRepo.authType;
        }

        function canSaveRepoSettings() {
            var repo = that.externalRepo;
            if (!canManageRepos() || !repo || !repo.repoUrl || (that.repoForm && that.repoForm.$invalid)) return false;
            if (repo.authType === 'ssh') return !requiresRepoAuth() || !!repo.authFile;
            if (repo.authType !== 'https') return false;
            if (!requiresRepoAuth() && !repo.authName && !repo.authPass) return true;
            return !!repo.authName && !!repo.authPass;
        }

        function isReadonlyPath(path) {
            return (that.repoType || '').toLowerCase() !== 'staticfs' && gfileService.isReadonlyPath(path);
        }

        function isReadonlyTarget(dir, name) {
            return isReadonlyPath(dir ? dir + '/' + name : name);
        }

        function warnReadonly() {
            messageService.toast('warning', $translate.instant('gfs.git.readonly_path'));
        }

        function showFileContent() {
            console.log('showFileContent', that.isShowFileContent);
            $timeout(function () {
                that.isShowFileContent = true;
            });
        }

        function editFileContent() {
            if (that.isReadonly) return;
            if (!that.isEditFileContent) {
                that.isEditFileContent = true;
            }

            if (that.isShowFileContent) {
                that.isShowFileContent = false;

                $timeout(function () {
                    that.isShowFileContent = true;
                });
            }
        }

        function cancel() {
            config.cancel && config.cancel();
        }

        function close() {
            config.cancel && config.cancel();
        }

        function saveClose() {
            var fileInfo = that.fileInfo;
            if (that.isReadonly || (that.isNew && (isReadonlyTarget(fileInfo.dir, fileInfo.name) ||
                [].concat(fileInfo.file || []).some(function (file) {
                    return isReadonlyTarget(fileInfo.dir, file.name);
                })))) {
                warnReadonly();
                return;
            }
            that.isSaving = true;
            if (that.isNew) {
                if (!that.fileInfo.file) {
                    gfileService.createFile(that.repoType, that.repo, that.fileInfo, function (progress) {
                        that.progress = progress;
                    }).then(function (data) {
                        that.isSaving = false;
                        config.success && config.success(data);
                        // messageService.toast('success', '操作成功');
                    }).catch(function (err) {
                        that.isSaving = false;
                        throw new FatalError(err);
                    });
                } else {
                    var allPromises = [];
                    angular.forEach(that.fileInfo.file, function (f) {
                        var fileInfoCopy = angular.copy(that.fileInfo);
                        fileInfoCopy.file = f;
                        var promise = gfileService.createFile(that.repoType, that.repo, fileInfoCopy, function (progress) {
                            f.progress = progress;
                        }).then(function (data) {
                            config.success && config.success(data);
                            return data;
                        }).catch(function (err) {
                            throw new FatalError(err);
                        }).finally(function () {
                            if (allPromises.length === that.fileInfo.file.length) {
                                that.isSaving = false;
                            }
                        });
                        allPromises.push(promise);
                    });

                    that.isSaving = true;

                    return $q.all(allPromises).then(function (results) {
                        return results;
                    }).catch(function (error) {
                        throw error;
                    });
                }
            } else {
                that.fileInfo.isContent = that.isEditFileContent;
                if (that.isEditFileContent) {
                    that.fileInfo.scriptContent = that.fileInfo.fileContent.content;
                }
                gfileService.updateFileInfo(that.repoType, that.repo, that.path, that.fileInfo).then(function (data) {
                    // messageService.toast('success', '操作成功');
                    that.isSaving = false;
                    config.success && config.success(data);
                }).catch(function (err) {
                    that.isSaving = false;
                    throw err;
                });
            }
        }

        function fixJGit() {
            gfileService.repair(that.repoType, that.repo).then(function (data) {
                if (data) {
                    messageService.toast('success', $translate.instant("gfs.basic.repair.success"));
                    gfileService.jgitInfo(that.repoType, that.repo).then(function (data) {
                        that.jgitInfo = JSON.stringify(data, null, 4);
                    });
                } else {
                    messageService.toast('error', $translate.instant("gfs.basic.repair.failed"));
                }
            }).catch(function (err) {
                messageService.toast('error', $translate.instant("gfs.basic.repair.failed") + err);
            });
        }

        function resetJGit() {
            if (!currentUser.hasPermission('sysadmin:*:*')) return;
            gfileService.resetJgit(that.repoType, that.repo).then(function (data) {
                if (data) {
                    gfileService.jgitInfo(that.repoType, that.repo).then(function (data) {
                        that.jgitInfo = JSON.stringify(data, null, 4);
                    });
                    messageService.toast('success', $translate.instant("gfs.modal.jgit_reset_success"));
                } else {
                    messageService.toast('error', $translate.instant("gfs.modal.jgit_reset_failed"));
                }
            }).catch(function (err) {
                messageService.toast('error', $translate.instant("gfs.modal.jgit_reset_failed") + err);
            });
        }

        function refreshJGit() {
            gfileService.jgitInfo(that.repoType, that.repo).then(function (data) {
                if (data) {
                    that.jgitInfo = JSON.stringify(data, null, 4);
                    messageService.toast('success', $translate.instant("gfs.basic.refresh.success"));
                } else {
                    messageService.toast('error', $translate.instant("gfs.basic.refresh.failed"));
                }
            }).catch(function (err) {
                messageService.toast('error', $translate.instant("gfs.basic.refresh.failed") + err);
            });
        }

        function saveSettingsClose() {
            if (that.isSaving || !canSaveRepoSettings()) return;
            var repo = that.externalRepo;
            var payload = {
                repoUrl: repo.repoUrl,
                branch: repo.branch || '',
                authType: repo.authType,
                jobInterval: repo.jobInterval || 10,
                enableInterval: repo.enableInterval,
                enableExternal: true
            };
            if (repo.id) payload.id = repo.id;
            if (repo.repoName) payload.repoName = repo.repoName;
            if (repo.authType === 'https' && repo.authName && repo.authPass) {
                payload.authName = repo.authName;
                payload.authPass = repo.authPass;
            }
            if (repo.authType === 'ssh' && repo.authFile) payload.authFile = repo.authFile;

            var label = $translate.instant('gfs.settings.init_repo_confirm_info', {repoUrl: _.escape(payload.repoUrl)});
            messageService.confirmDanger($translate.instant('gfs.settings.init_repo_confirm'), label, function () {
                if (that.isSaving || !canManageRepos()) return;
                that.isSaving = true;
                gfileService.initGitRepo(that.repo, payload).then(function (data) {
                    if (data.result === 'success') {
                        config.success && config.success(data);
                        messageService.toast('success', $translate.instant('gfs.settings.init_repo_success'));
                    } else {
                        messageService.toast('error', $translate.instant('gfs.settings.init_repo_error'));
                    }
                }).catch(function (err) {
                    messageService.toast('error', $translate.instant('gfs.settings.init_repo_error'), err.message || err);
                }).finally(function () {
                    that.isSaving = false;
                });
            });
        }

        function resetSettingClose() {
            if (!currentUser.hasPermission('sysadmin:*:*')) return;
            messageService.confirmDanger($translate.instant("gfs.settings.reset_repo_confirm"), $translate.instant("gfs.settings.reset_repo_confirm_info"), function () {
                gfileService.initBuiltinRepo().then(function (data) {
                    that.isSaving = false;
                    config.success && config.success(data);
                    refreshState();
                    messageService.toast('success', $translate.instant('gfs.settings.reset_repo_success'));
                }).catch(function (err) {
                    that.isSaving = false;
                    // throw err;
                    messageService.toast('error', $translate.instant('gfs.settings.reset_repo_error') + ":" + err);
                });
            })
        }

        function refreshRepo(refreshDirectory) {
            if (that.tableConfig.reloadData) that.tableConfig.reloadData();
            if (refreshDirectory !== false && config.onRepoChange) config.onRepoChange();
        }

        function refreshState() {
            $timeout(function () {
                $state.reload();
            }, 1000);
        }

        function saveDirClose() {
            var name = that.isEdit ? that.folderName : that.dirInfo.name;
            if (that.isReadonly || isReadonlyTarget(config.dir, name)) {
                warnReadonly();
                return;
            }
            if (that.isEdit) {
                gfileService.addFolder(config, that.folderName, that.folderDesc).then(function (progress) {
                    that.progress = progress;
                }).then(function (data) {
                    config.success && config.success(data);
                    // messageService.toast('success', '操作成功');
                }).catch(function (err) {
                    throw new FatalError(err);
                });
            } else {
                gfileService.editFolder(config, that.dirInfo.name, that.dirInfo.desc).then(function (progress) {
                    that.progress = progress;
                }).then(function (data) {
                    config.success && config.success(data);
                    // messageService.toast('success', '操作成功');
                }).catch(function (err) {
                    throw new FatalError(err);
                });
            }
        }

        function saveSyncClose() {
            if (!currentUser.hasPermission('sysadmin:*:*')) return;
            var fileInfo = that.fileInfo;
            var sourceName = _.last(_.trimEnd(fileInfo.path, '/').split('/'));
            if (that.isReadonly || (fileInfo.syncMode === 'ExtractToDir' && isReadonlyTarget(fileInfo.dir, sourceName))) {
                warnReadonly();
                return;
            }
            gfileService.syncFile(that.repoType, that.repo, that.fileInfo, function (progress) {
                that.progress = progress;
            }).then(function (data) {
                that.isSaving = false;
                config.success && config.success(data);
                // messageService.toast('success', '操作成功');
            }).catch(function (err) {
                that.isSaving = false;
                throw new FatalError(err);
            });
        }
    }
})();
