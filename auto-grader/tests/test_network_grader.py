from graders.network_grader import (
    RUBRICS,
    evaluate_outputs,
    validate_lab_target,
)


def test_target_must_be_inside_private_lab_cidr() -> None:
    networks = (validate_network("10.80.0.0/16"),)

    assert str(validate_lab_target("10.80.1.10", networks)) == "10.80.1.10"


def test_target_rejects_public_and_unapproved_addresses() -> None:
    networks = (validate_network("10.80.0.0/16"),)

    for target in ("8.8.8.8", "10.81.1.10", "127.0.0.1", "169.254.1.1"):
        try:
            validate_lab_target(target, networks)
        except ValueError:
            continue
        raise AssertionError(f"Alamat di luar lab seharusnya ditolak: {target}")


def test_basic_vlan_rubric_reports_diagnostics_for_missing_setup() -> None:
    rubric = RUBRICS["basic-routing-vlan"]
    outputs = {command: "[]" for command in rubric.commands}

    results = evaluate_outputs("basic-routing-vlan", outputs)

    assert [result.check_id for result in results] == [
        "interfaces",
        "vlan",
        "addressing",
        "routing",
    ]
    assert all(not result.passed for result in results)
    assert all(result.feedback for result in results)


def test_vlan_rubric_detects_active_vlan_and_route() -> None:
    commands = RUBRICS["basic-routing-vlan"].commands
    outputs = {
        commands[0]: '[{"ifname":"eth1","operstate":"UP"}]',
        commands[1]: (
            '[{"ifname":"eth1.10","linkinfo":{"info_kind":"vlan",'
            '"info_data":{"id":10}}}]'
        ),
        commands[2]: (
            '[{"ifname":"eth1.10","addr_info":[{"family":"inet",'
            '"scope":"global","local":"10.10.10.1"}]}]'
        ),
        commands[3]: '[{"dst":"10.10.20.0/24","gateway":"10.0.0.2"}]',
    }

    results = evaluate_outputs("basic-routing-vlan", outputs)

    assert all(result.passed for result in results)


def validate_network(value: str):
    from ipaddress import ip_network

    return ip_network(value)
