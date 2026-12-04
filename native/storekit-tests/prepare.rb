# Explicit test-only project generation. Never called by commercial preparation.
require "xcodeproj"
require "fileutils"
abort "StoreKit tests require test edition" unless ENV.fetch("CMF_EDITION", "test") == "test"
root = File.expand_path("..", __dir__)
Dir.chdir(root)
project = Xcodeproj::Project.open("ios/App/App.xcodeproj")
app = project.targets.find { |t| t.name == "App" } or abort "App target missing"
name = "CMFStoreKitTests"
abort "Use a clean generated iOS project for StoreKit tests" if project.targets.any? { |t| t.name == name }
dir = "ios/App/#{name}"
FileUtils.mkdir_p(dir)
FileUtils.cp("storekit-tests/CMFStoreKitTests.swift", dir)
FileUtils.cp("platform/CMFStoreKitPolicy.swift", dir)
FileUtils.cp("CMF-Pro.storekit", dir)
group = project.main_group.new_group(name, name)
test = project.new_target(:unit_test_bundle, name, :ios, "16.0")
test.add_dependency(app)
test.source_build_phase.add_file_reference(group.new_file("CMFStoreKitTests.swift"), true)
test.source_build_phase.add_file_reference(group.new_file("CMFStoreKitPolicy.swift"), true)
test.resources_build_phase.add_file_reference(group.new_file("CMF-Pro.storekit"), true)
test.build_configurations.each do |c|
  c.build_settings.merge!({
    # Explicit product/executable names: Xcode otherwise resolves the bundle to PlugIns/.xctest.
    "PRODUCT_NAME" => name,
    "EXECUTABLE_NAME" => name,
    "PRODUCT_BUNDLE_IDENTIFIER" => "it.condominiominimofacile.app.storekittests",
    "GENERATE_INFOPLIST_FILE" => "YES",
    "SWIFT_VERSION" => "5.0",
    "TEST_HOST" => "$(BUILT_PRODUCTS_DIR)/App.app/App",
    "BUNDLE_LOADER" => "$(TEST_HOST)",
    "CODE_SIGN_STYLE" => "Manual",
    "CODE_SIGN_IDENTITY" => "-",
    "DEVELOPMENT_TEAM" => "",
    "IPHONEOS_DEPLOYMENT_TARGET" => "16.0",
    "LD_RUNPATH_SEARCH_PATHS" => "$(inherited) @executable_path/Frameworks @loader_path/Frameworks"
  })
  c.build_settings["SWIFT_ACTIVE_COMPILATION_CONDITIONS"] = "$(inherited) DEBUG" if c.name == "Debug"
end
project.save
scheme = Xcodeproj::XCScheme.new
scheme.configure_with_targets(app, test, launch_target: true)
scheme.save_as(project.path, name, true)
puts "Prepared hosted local StoreKit XCTest; no store account, purchase or distribution."
