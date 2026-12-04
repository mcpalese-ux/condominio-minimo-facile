require "xcodeproj"
project = Xcodeproj::Project.open("ios/App/App.xcodeproj")
target = project.targets.find { |t| t.name == "App" } or abort "App target missing"
group = project.main_group.find_subpath("App", false) or abort "App group missing"
ref = group.files.find { |f| f.path == "PrivacyInfo.xcprivacy" } || group.new_file("PrivacyInfo.xcprivacy")
target.resources_build_phase.add_file_reference(ref, true)
source = group.files.find { |f| f.path == "CMFDocumentsPlugin.swift" } || group.new_file("CMFDocumentsPlugin.swift")
target.source_build_phase.add_file_reference(source, true)
policy = group.files.find { |f| f.path == "CMFStoreKitPolicy.swift" } || group.new_file("CMFStoreKitPolicy.swift")
target.source_build_phase.add_file_reference(policy, true)
commercial = ENV.fetch("CMF_EDITION", "test") == "commercial"
license = group.files.find { |f| f.path == "CMFLicensePlugin.swift" }
if commercial
  license.remove_from_project if license
else
  license ||= group.new_file("CMFLicensePlugin.swift")
  target.source_build_phase.add_file_reference(license, true)
end
entitlements = group.files.find { |f| f.path == "CMFCommercialEntitlements.swift" }
if commercial
  entitlements ||= group.new_file("CMFCommercialEntitlements.swift")
  target.source_build_phase.add_file_reference(entitlements, true)
else
  entitlements.remove_from_project if entitlements
end
project.save

# Separate shared local StoreKit scheme; never modify the default App scheme.
require "fileutils"
require "rexml/document"
scheme_dir = "ios/App/App.xcodeproj/xcshareddata/xcschemes"
if commercial
  FileUtils.rm_f(File.join(scheme_dir, "CMF-StoreKit-Local.xcscheme"))
  FileUtils.rm_f("ios/App/CMF-Pro.storekit")
  exit 0
end
base = File.join(scheme_dir, "App.xcscheme")
# Capacitor may generate only an implicit App scheme on a clean checkout.
# Materialize it from the actual application target before cloning it.
unless File.file?(base)
  scheme = Xcodeproj::XCScheme.new
  scheme.configure_with_targets(target, nil, launch_target: true)
  scheme.save_as(project.path, "App", true)
end
abort "Default App scheme missing" unless File.file?(base)
FileUtils.cp("CMF-Pro.storekit", "ios/App/CMF-Pro.storekit")
doc = REXML::Document.new(File.read(base))
launch = doc.root.elements["LaunchAction"] or abort "LaunchAction missing"
launch.attributes["buildConfiguration"] = "Debug"
args = launch.elements["CommandLineArguments"] || launch.add_element("CommandLineArguments")
args.add_element("CommandLineArgument", {"argument"=>"--cmf-storekit-local-test", "isEnabled"=>"YES"})
launch.delete_element("StoreKitConfigurationFileReference")
launch.add_element("StoreKitConfigurationFileReference", {"identifier"=>"../../CMF-Pro.storekit"})
File.open(File.join(scheme_dir, "CMF-StoreKit-Local.xcscheme"), "w"){|out| doc.write(out, 2)}
